import jwt from "jsonwebtoken";
import { AppDataSource } from "../config/configDB.js";
import { Persona } from "../models/persona.model.js";
import { handleErrorClient } from "../handlers/responseHandlers.js";
import { JWT_SECRET } from "../config/configEnv.js";

// Middleware principal: valida el JWT y consulta la BD en tiempo real
export async function authMiddleware(req, res, next) {
  const token = req.cookies?.auth || req.headers.authorization?.replace("Bearer ", "");

  if (!token) {
    return handleErrorClient(
      res,
      401,
      "Acceso denegado. No se proporcionó token de autenticación.",
    );
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);

    // Consulta en tiempo real a la base de datos
    const personaRepo = AppDataSource.getRepository(Persona);
    const persona = await personaRepo.findOne({
      where: { id: payload.id_persona },
      relations: {
        usuario: true,
        administrador: true,
        docente: true,
        alumno: true,
      },
    });

    if (!persona) {
      return handleErrorClient(
        res,
        401,
        "Acceso denegado. El usuario no existe o fue dado de baja.",
      );
    }

    if (persona.usuario && persona.usuario.activo === false) {
      return handleErrorClient(
        res,
        403,
        "Acceso denegado. La cuenta de usuario está desactivada.",
      );
    }

    // Calcular los roles vigentes en este momento
    const roles = [];
    if (persona.administrador) roles.push("admin");
    if (persona.docente) roles.push("docente");
    if (persona.alumno) roles.push("alumno");

    req.usuario = {
      id: payload.id_usuario,
      id_usuario: payload.id_usuario,
      id_persona: persona.id,
      rut: persona.rut,
      nombres: persona.nombres,
      apellido_paterno: persona.apellido_paterno,
      email: persona.email,
      roles,
      id_docente: persona.docente?.id || null,
      id_alumno: persona.alumno?.id || null,
    };

    next();
  } catch (error) {
    return handleErrorClient(
      res,
      401,
      "Token inválido o expirado.",
      error.message,
    );
  }
}

// Verificador de roles directos
export function verificarRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return handleErrorClient(res, 401, "Acceso denegado. No autenticado.");
    }

    const { roles } = req.usuario;
    const tieneAcceso = rolesPermitidos.some((r) => roles.includes(r));

    if (!tieneAcceso) {
      return handleErrorClient(
        res,
        403,
        `Acceso denegado. Se requiere uno de los roles: ${rolesPermitidos.join(", ")}`,
      );
    }

    next();
  };
}

// Atajos semánticos para rutas
export const esAdmin = verificarRol("admin");
export const esDocente = verificarRol("docente");
export const esAlumno = verificarRol("alumno");
export const esDocenteOAdmin = verificarRol("admin", "docente");
