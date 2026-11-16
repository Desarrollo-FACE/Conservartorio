import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetAgrupaciones,
  handleGetAgrupacion,
  handleCreateAgrupacion,
  handleUpdateAgrupacion,
  handleDeleteAgrupacion,
  handleGetIntegrantes,
} from "../controllers/agrupacion.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetAgrupaciones);
router.get("/:id", esDocenteOAdmin, handleGetAgrupacion);
router.get("/:id/integrantes", esDocenteOAdmin, handleGetIntegrantes);
router.post("/", esAdmin, handleCreateAgrupacion);
router.patch("/:id", esAdmin, handleUpdateAgrupacion);
router.delete("/:id", esAdmin, handleDeleteAgrupacion);

export default router;
