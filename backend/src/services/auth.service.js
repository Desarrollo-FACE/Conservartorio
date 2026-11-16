import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { getUsuarioForLogin } from "./usuario.service.js";
import { JWT_SECRET } from "../config/configEnv.js";

export async function loginUsuario(rut, password) {
  const usuario = await getUsuarioForLogin(rut);
  if (!usuario) {
    throw new Error("Credenciales incorrectas.");
  }

  const isMatch = await bcrypt.compare(password, usuario.password);
  if (!isMatch) {
    throw new Error("Credenciales incorrectas.");
  }

  if (usuario.activo === false) {
    throw new Error("Esta cuenta ha sido desactivada. Comuníquese con el administrador.");
  }

  const roles = [];
  if (usuario.persona?.administrador) roles.push("admin");
  if (usuario.persona?.docente) roles.push("docente");
  if (usuario.persona?.alumno) roles.push("alumno");

  // El token solo contiene los identificadores mínimos; los roles se verifican en BD en cada petición
  const payload = {
    id_usuario: usuario.id,
    id_persona: usuario.persona.id,
  };

  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "8h" });

  const usuarioRespuesta = {
    id_usuario: usuario.id,
    id_persona: usuario.persona.id,
    rut: usuario.persona.rut,
    nombres: usuario.persona.nombres,
    apellido_paterno: usuario.persona.apellido_paterno,
    apellido_materno: usuario.persona.apellido_materno,
    email: usuario.persona.email,
    roles,
  };

  return { usuario: usuarioRespuesta, token };
}
