import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetMatriculas,
  handleGetMatricula,
  handleGetMatriculasByAlumno,
  handleCreateMatricula,
  handleUpdateMatricula,
  handleDeleteMatricula,
} from "../controllers/matricula.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetMatriculas);
router.post("/", esAdmin, handleCreateMatricula);
router.get("/alumno/:idAlumno", esDocenteOAdmin, handleGetMatriculasByAlumno);
router.get("/:id", esDocenteOAdmin, handleGetMatricula);
router.patch("/:id", esAdmin, handleUpdateMatricula);
router.delete("/:id", esAdmin, handleDeleteMatricula);

export default router;
