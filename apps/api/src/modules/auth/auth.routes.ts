import { Router } from "express";
import { z } from "zod";
import { login } from "./auth.service.js";

const router = Router();

router.post("/login", async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(6)
  });

  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Datos inválidos", errors: parsed.error.flatten() });
  }

  try {
    const result = await login(parsed.data.email, parsed.data.password, req.ip);
    return res.json(result);
  } catch (error) {
    return res.status(401).json({ message: error instanceof Error ? error.message : "No autorizado" });
  }
});

export default router;
