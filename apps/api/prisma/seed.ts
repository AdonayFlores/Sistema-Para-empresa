import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
const prisma = new PrismaClient();

async function main() {
  const company = await prisma.company.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      name: process.env.SEED_COMPANY_NAME || "Empresa Demo S.A. de C.V."
    }
  });

  const permissions = [
    ["users.read", "Ver usuarios"],
    ["accounting.write", "Escribir contabilidad"],
    ["accounting.read", "Ver contabilidad"],
    ["audit.read", "Ver bitácora"]
  ] as const;

  for (const [key, name] of permissions) {
    await prisma.permission.upsert({
      where: { key },
      update: { name },
      create: { key, name }
    });
  }

  const adminRole = await prisma.role.upsert({
    where: { key: "ADMIN" },
    update: { name: "Administrador" },
    create: { key: "ADMIN", name: "Administrador" }
  });

  const allPermissions = await prisma.permission.findMany();
  for (const permission of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole.id,
          permissionId: permission.id
        }
      },
      update: {},
      create: {
        roleId: adminRole.id,
        permissionId: permission.id
      }
    });
  }

  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || "Cambiar123*", 10);

  await prisma.user.upsert({
    where: { email: process.env.SEED_ADMIN_EMAIL || "admin@empresa.com" },
    update: {
      fullName: "Administrador General",
      passwordHash,
      companyId: company.id,
      roleId: adminRole.id,
      isActive: true
    },
    create: {
      fullName: "Administrador General",
      email: process.env.SEED_ADMIN_EMAIL || "admin@empresa.com",
      passwordHash,
      companyId: company.id,
      roleId: adminRole.id,
      isActive: true
    }
  });

  const now = new Date();
  const year = now.getFullYear();
  await prisma.fiscalPeriod.upsert({
    where: { id: "00000000-0000-0000-0000-000000000101" },
    update: {},
    create: {
      id: "00000000-0000-0000-0000-000000000101",
      companyId: company.id,
      name: `Período ${year}`,
      startDate: new Date(`${year}-01-01T00:00:00.000Z`),
      endDate: new Date(`${year}-12-31T23:59:59.999Z`),
      status: "OPEN"
    }
  });

  const accounts = [
    ["1", "Activo", "ASSET", 1, false],
    ["1.1", "Activo corriente", "ASSET", 2, false],
    ["1.1.1", "Caja y bancos", "ASSET", 3, false],
    ["1.1.1.01", "Caja general", "ASSET", 4, true],
    ["1.1.1.02", "Banco cuenta corriente", "ASSET", 4, true],
    ["2", "Pasivo", "LIABILITY", 1, false],
    ["2.1", "Pasivo corriente", "LIABILITY", 2, false],
    ["2.1.1.01", "Proveedores", "LIABILITY", 4, true],
    ["3", "Patrimonio", "EQUITY", 1, false],
    ["3.1.1.01", "Capital social", "EQUITY", 4, true],
    ["4", "Ingresos", "REVENUE", 1, false],
    ["4.1.1.01", "Ventas", "REVENUE", 4, true],
    ["5", "Gastos", "EXPENSE", 1, false],
    ["5.1.1.01", "Gastos administrativos", "EXPENSE", 4, true]
  ] as const;

  for (const [code, name, type, level, allowsEntries] of accounts) {
    await prisma.account.upsert({
      where: { companyId_code: { companyId: company.id, code } },
      update: { name, type, level, allowsEntries },
      create: { companyId: company.id, code, name, type, level, allowsEntries }
    });
  }

  console.log("Seed completado");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
