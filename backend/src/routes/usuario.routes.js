import { Router } from "express";
import { authMiddleware, esAdmin } from "../middleware/auth.middleware.js";
import {
  handleGetUsuarios,
  handleCreateUsuario,
  handleDeleteUsuario,
  handleGetUsuario,
  handleUpdateUsuario,
} from "../controllers/usuario.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esAdmin, handleGetUsuarios);
router.post("/", esAdmin, handleCreateUsuario);
router.get("/:id", esAdmin, handleGetUsuario);
router.delete("/:id", esAdmin, handleDeleteUsuario);
router.patch("/:id", esAdmin, handleUpdateUsuario);

export default router;
