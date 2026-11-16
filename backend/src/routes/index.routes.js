import { Router } from "express";
import authRoutes from "./auth.routes.js";
import usuarioRoutes from "./usuario.routes.js";
import alumnoRoutes from "./alumno.routes.js";
import docenteRoutes from "./docente.routes.js";
import cursoRoutes from "./curso.routes.js";
import matriculaRoutes from "./matricula.routes.js";
import prestamoRoutes from "./prestamo.routes.js";
import instrumentoRoutes from "./instrumento.routes.js";
import beneficioRoutes from "./beneficio.routes.js";
import agrupacionRoutes from "./agrupacion.routes.js";
import apoderadoRoutes from "./apoderado.routes.js";
import personaRoutes from "./persona.routes.js";
import cargaDatosRoutes from "./cargaDatos.routes.js";

export function routerApi(app) {
  const router = Router();
  app.use("/api", router);

  router.use("/auth", authRoutes);
  router.use("/personas", personaRoutes);
  router.use("/usuarios", usuarioRoutes);
  router.use("/alumnos", alumnoRoutes);
  router.use("/apoderados", apoderadoRoutes);
  router.use("/docentes", docenteRoutes);
  router.use("/cursos", cursoRoutes);
  router.use("/matriculas", matriculaRoutes);
  router.use("/prestamos", prestamoRoutes);
  router.use("/instrumentos", instrumentoRoutes);
  router.use("/beneficios", beneficioRoutes);
  router.use("/agrupaciones", agrupacionRoutes);
  router.use("/carga-datos", cargaDatosRoutes);
}
