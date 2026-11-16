import { Router } from "express";
import {
  handleLogin,
  handleLogout,
  handleGetMe,
} from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/login", handleLogin);

router.use(authMiddleware);

router.post("/logout", handleLogout);
router.get("/me", handleGetMe);

export default router;
