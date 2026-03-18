import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/prisma.js";
import { env } from "../../config/env.js";
import { writeAuditLog } from "../audit/audit.service.js";

export async function login(email: string, password: string, ipAddress?: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    include: { role: true }
  });

  if (!user || !user.isActive) {
    throw new Error("Credenciales inválidas");
  }

  const valid = await bcrypt.compare(password, user.passwordHash);

  if (!valid) {
    throw new Error("Credenciales inválidas");
  }

  const payload = {
    userId: user.id,
    companyId: user.companyId,
    role: user.role.key
  };

  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_EXPIRES_IN
  });

  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.REFRESH_TOKEN_EXPIRES_IN
  });

  await writeAuditLog({
    userId: user.id,
    companyId: user.companyId,
    action: "LOGIN",
    entity: "AUTH",
    entityId: user.id,
    ipAddress
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role.key,
      companyId: user.companyId
    }
  };
}
