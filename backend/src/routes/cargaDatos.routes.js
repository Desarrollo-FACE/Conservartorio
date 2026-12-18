import { Router } from "express";
import { authMiddleware, esAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authMiddleware);

router.post("/alumnos", esAdmin, (req, res) => {
  return res.status(503).json({
    status: "Service unavailable",
    message: "La carga de datos desde Excel está deshabilitada temporalmente.",
  });
});

export default router;
