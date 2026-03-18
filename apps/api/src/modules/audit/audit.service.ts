import { prisma } from "../../config/prisma.js";

type AuditInput = {
  userId?: string;
  companyId?: string;
  action: string;
  entity: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string;
};

export async function writeAuditLog(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      userId: input.userId,
      companyId: input.companyId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      before: input.before ? JSON.stringify(input.before) : null,
      after: input.after ? JSON.stringify(input.after) : null,
      ipAddress: input.ipAddress
    }
  });
}
