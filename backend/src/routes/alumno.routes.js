import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetAlumnos,
  handleGetAlumno,
  handleGetAlumnoByRut,
  handleCreateAlumno,
  handleUpdateAlumno,
  handleDeleteAlumno,
} from "../controllers/alumno.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetAlumnos);
router.get("/rut/:rut", esDocenteOAdmin, handleGetAlumnoByRut);
router.get("/:id", esDocenteOAdmin, handleGetAlumno);
router.post("/", esAdmin, handleCreateAlumno);
router.patch("/:id", esAdmin, handleUpdateAlumno);
router.delete("/:id", esAdmin, handleDeleteAlumno);

export default router;
