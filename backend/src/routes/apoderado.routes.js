import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetApoderados,
  handleGetApoderado,
  handleCreateApoderado,
  handleVincularApoderado,
  handleDesvincularApoderado,
} from "../controllers/apoderado.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetApoderados);
router.get("/:id", esDocenteOAdmin, handleGetApoderado);
router.post("/", esAdmin, handleCreateApoderado);
router.post("/vincular", esAdmin, handleVincularApoderado);
router.delete("/:idApoderado/alumnos/:idAlumno", esAdmin, handleDesvincularApoderado);

export default router;
