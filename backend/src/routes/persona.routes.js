import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetPersonas,
  handleGetPersona,
  handleGetPersonaByRut,
  handleCreatePersona,
  handleUpdatePersona,
  handleDeletePersona,
} from "../controllers/persona.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetPersonas);
router.get("/rut/:rut", esDocenteOAdmin, handleGetPersonaByRut);
router.get("/:id", esDocenteOAdmin, handleGetPersona);
router.post("/", esAdmin, handleCreatePersona);
router.patch("/:id", esAdmin, handleUpdatePersona);
router.delete("/:id", esAdmin, handleDeletePersona);

export default router;
