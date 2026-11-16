import { Router } from "express";
import multer from "multer";
import { authMiddleware, esAdmin } from "../middleware/auth.middleware.js";
import { handleCargaDatos } from "../controllers/cargaDatos.controller.js";

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const isExcel =
      file.originalname.endsWith(".xlsx") ||
      file.originalname.endsWith(".xls") ||
      file.mimetype ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      file.mimetype === "application/vnd.ms-excel" ||
      file.mimetype === "application/octet-stream";

    if (isExcel) {
      cb(null, true);
    } else {
      cb(new Error("Formato inválido. Solo se admiten archivos Excel (.xlsx o .xls)."));
    }
  },
});

const router = Router();

router.use(authMiddleware);

router.post(
  "/alumnos",
  esAdmin,
  (req, res, next) => {
    upload.single("archivo")(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          status: "Client error",
          message: err.message || "Error al subir el archivo Excel.",
        });
      }
      next();
    });
  },
  handleCargaDatos,
);

export default router;
