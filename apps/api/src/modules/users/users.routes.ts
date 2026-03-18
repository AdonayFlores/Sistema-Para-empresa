import { Router } from "express";
import { prisma } from "../../config/prisma.js";
import { authRequired } from "../../middleware/auth.js";
import { requirePermission } from "../../middleware/require-permission.js";

const router = Router();

router.get("/me", authRequired, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    include: { role: true, company: true }
  });

  res.json(user);
});

router.get("/users", authRequired, requirePermission("users.read"), async (req, res) => {
  const users = await prisma.user.findMany({
    where: { companyId: req.auth!.companyId },
    include: { role: true },
    orderBy: { createdAt: "desc" }
  });

  res.json(users);
});

export default router;
