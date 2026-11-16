import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetDocentes,
  handleGetDocente,
  handleCreateDocente,
  handleUpdateDocente,
  handleDeleteDocente,
} from "../controllers/docente.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetDocentes);
router.get("/:id", esDocenteOAdmin, handleGetDocente);
router.post("/", esAdmin, handleCreateDocente);
router.patch("/:id", esAdmin, handleUpdateDocente);
router.delete("/:id", esAdmin, handleDeleteDocente);

export default router;
