import { Router } from "express";
import {
  authMiddleware,
  esAdmin,
  esDocenteOAdmin,
} from "../middleware/auth.middleware.js";
import {
  handleGetBeneficios,
  handleGetBeneficio,
  handleCreateBeneficio,
  handleUpdateBeneficio,
  handleDeleteBeneficio,
} from "../controllers/beneficio.controller.js";

const router = Router();

router.use(authMiddleware);

router.get("/", esDocenteOAdmin, handleGetBeneficios);
router.get("/:id", esDocenteOAdmin, handleGetBeneficio);
router.post("/", esAdmin, handleCreateBeneficio);
router.patch("/:id", esAdmin, handleUpdateBeneficio);
router.delete("/:id", esAdmin, handleDeleteBeneficio);

export default router;
