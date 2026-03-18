import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { authRequired } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/require-permission.js";
import { writeAuditLog } from "../audit/audit.service.js";

const router = Router();

router.get("/accounting/chart-of-accounts", authRequired, async (req, res) => {
  const accounts = await prisma.account.findMany({
    where: { companyId: req.auth!.companyId },
    orderBy: [{ code: "asc" }]
  });

  res.json(accounts);
});

router.post("/accounting/chart-of-accounts", authRequired, requirePermission("accounting.write"), async (req, res) => {
  const schema = z.object({
    code: z.string().min(1),
    name: z.string().min(1),
    type: z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]),
    parentId: z.string().uuid().optional().nullable(),
    level: z.coerce.number().int().min(1).max(10).default(1),
    allowsEntries: z.boolean().default(true)
  });

  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Datos inválidos", errors: parsed.error.flatten() });
  }

  const account = await prisma.account.create({
    data: {
      ...parsed.data,
      companyId: req.auth!.companyId
    }
  });

  await writeAuditLog({
    userId: req.auth!.userId,
    companyId: req.auth!.companyId,
    action: "CREATE",
    entity: "ACCOUNT",
    entityId: account.id,
    after: account,
    ipAddress: req.ip
  });

  res.status(201).json(account);
});

router.get("/accounting/periods", authRequired, async (req, res) => {
  const periods = await prisma.fiscalPeriod.findMany({
    where: { companyId: req.auth!.companyId },
    orderBy: [{ startDate: "desc" }]
  });

  res.json(periods);
});

router.post("/accounting/journal-entries", authRequired, requirePermission("accounting.write"), async (req, res) => {
  const schema = z.object({
    periodId: z.string().uuid(),
    date: z.string().datetime(),
    reference: z.string().min(1),
    description: z.string().min(1),
    lines: z.array(z.object({
      accountId: z.string().uuid(),
      description: z.string().optional().nullable(),
      debit: z.coerce.number().min(0),
      credit: z.coerce.number().min(0)
    })).min(2)
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Datos inválidos", errors: parsed.error.flatten() });
  }

  const totalDebit = parsed.data.lines.reduce((sum, line) => sum + line.debit, 0);
  const totalCredit = parsed.data.lines.reduce((sum, line) => sum + line.credit, 0);

  if (Number(totalDebit.toFixed(2)) !== Number(totalCredit.toFixed(2))) {
    return res.status(400).json({ message: "La partida no está cuadrada" });
  }

  const period = await prisma.fiscalPeriod.findFirst({
    where: { id: parsed.data.periodId, companyId: req.auth!.companyId }
  });

  if (!period) {
    return res.status(404).json({ message: "Período no encontrado" });
  }

  if (period.status !== "OPEN") {
    return res.status(400).json({ message: "El período no está abierto" });
  }

  const entry = await prisma.journalEntry.create({
    data: {
      companyId: req.auth!.companyId,
      periodId: parsed.data.periodId,
      date: new Date(parsed.data.date),
      reference: parsed.data.reference,
      description: parsed.data.description,
      status: "POSTED",
      createdById: req.auth!.userId,
      lines: {
        create: parsed.data.lines.map((line) => ({
          accountId: line.accountId,
          description: line.description,
          debit: line.debit,
          credit: line.credit
        }))
      }
    },
    include: { lines: true }
  });

  await writeAuditLog({
    userId: req.auth!.userId,
    companyId: req.auth!.companyId,
    action: "CREATE",
    entity: "JOURNAL_ENTRY",
    entityId: entry.id,
    after: entry,
    ipAddress: req.ip
  });

  res.status(201).json(entry);
});

router.get("/accounting/journal-entries", authRequired, async (req, res) => {
  const entries = await prisma.journalEntry.findMany({
    where: { companyId: req.auth!.companyId },
    include: { lines: true, period: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }]
  });

  res.json(entries);
});

export default router;
