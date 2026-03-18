import { Router } from "express";
import healthRoutes from "../modules/health/health.routes.js";
import authRoutes from "../modules/auth/auth.routes.js";
import usersRoutes from "../modules/users/users.routes.js";
import accountingRoutes from "../modules/accounting/accounting.routes.js";

const router = Router();

router.use(healthRoutes);
router.use("/auth", authRoutes);
router.use(usersRoutes);
router.use(accountingRoutes);

export default router;
