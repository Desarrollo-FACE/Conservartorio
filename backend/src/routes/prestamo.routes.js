import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetPrestamos,
  handleGetPrestamo,
  handleGetPrestamosByAlumno,
  handleCreatePrestamo,
  handleUpdatePrestamo,
  handleDeletePrestamo,
} from "../controllers/prestamo.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetPrestamos);
router.post("/", esDocenteOAdmin, handleCreatePrestamo);
router.get("/alumno/:idAlumno", esDocenteOAdmin, handleGetPrestamosByAlumno);
router.get("/:id", esDocenteOAdmin, handleGetPrestamo);
router.patch("/:id", esDocenteOAdmin, handleUpdatePrestamo);
router.delete("/:id", esAdmin, handleDeletePrestamo);

export default router;
