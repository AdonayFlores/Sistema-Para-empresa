import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";

export function requirePermission(permissionKey: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth?.userId) {
      return res.status(401).json({ message: "No autorizado" });
    }

    const role = await prisma.role.findUnique({
      where: { key: req.auth.role },
      include: {
        permissions: {
          include: {
            permission: true
          }
        }
      }
    });

    const allowed = role?.permissions.some((rp) => rp.permission.key === permissionKey);

    if (!allowed) {
      return res.status(403).json({ message: "Permiso insuficiente" });
    }

    next();
  };
}
