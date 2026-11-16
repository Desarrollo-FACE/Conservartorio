import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetCursos,
  handleGetCurso,
  handleCreateCurso,
  handleUpdateCurso,
  handleDeleteCurso,
  handleInscribirAlumno,
  handleActualizarNota,
  handleRetirarAlumno,
} from "../controllers/curso.controller.js";

const router = Router();

router.use(authMiddleware);

// Consultar cursos (Admin ve todos, Docente ve los que dicta)
router.get("/", esDocenteOAdmin, handleGetCursos);
router.get("/:id", esDocenteOAdmin, handleGetCurso);

// Gestión de estructura de cursos (Solo Admin)
router.post("/", esAdmin, handleCreateCurso);
router.patch("/:id", esAdmin, handleUpdateCurso);
router.delete("/:id", esAdmin, handleDeleteCurso);

// Gestión académica: Inscripciones y Notas (Admin o Docente asignado)
router.post("/:idCurso/alumnos/:idAlumno", esDocenteOAdmin, handleInscribirAlumno);
router.patch("/:idCurso/alumnos/:idAlumno", esDocenteOAdmin, handleActualizarNota);
router.delete("/:idCurso/alumnos/:idAlumno", esDocenteOAdmin, handleRetirarAlumno);

export default router;
