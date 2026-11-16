import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetInstrumentos,
  handleGetInstrumento,
  handleCreateInstrumento,
  handleUpdateInstrumento,
  handleDeleteInstrumento,
} from "../controllers/instrumento.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetInstrumentos);
router.get("/:id", esDocenteOAdmin, handleGetInstrumento);
router.post("/", esAdmin, handleCreateInstrumento);
router.patch("/:id", esAdmin, handleUpdateInstrumento);
router.delete("/:id", esAdmin, handleDeleteInstrumento);

export default router;
