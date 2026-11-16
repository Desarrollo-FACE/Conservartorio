import { AppDataSource } from "../config/configDB.js";
import { Persona } from "../models/persona.model.js";
import { Usuario } from "../models/usuario.model.js";
import { Administrador } from "../models/administrador.model.js";
import { Docente } from "../models/docente.model.js";
import { Alumno } from "../models/alumno.model.js";
import { Apoderado } from "../models/apoderado.model.js";
import {
  findOrCreatePersona,
  updatePersona as updatePersonaService,
  getPersonaById as getPersonaFromService,
  deletePersona as deletePersonaService,
} from "./persona.service.js";
import { normalizarRut } from "../validations/rut.helper.js";
import bcrypt from "bcrypt";

export const personaRepository = AppDataSource.getRepository(Persona);
export const usuarioRepository = AppDataSource.getRepository(Usuario);
export const adminRepository = AppDataSource.getRepository(Administrador);
export const docenteRepository = AppDataSource.getRepository(Docente);
export const alumnoRepository = AppDataSource.getRepository(Alumno);
export const apoderadoRepository = AppDataSource.getRepository(Apoderado);

const relationsCompletas = {
  usuario: true,
  administrador: true,
  docente: true,
  alumno: true,
  apoderado: true,
};

function formatearPersonaConRoles(persona) {
  if (!persona) return null;
  const roles = [];
  if (persona.administrador) roles.push("admin");
  if (persona.docente) roles.push("docente");
  if (persona.alumno) roles.push("alumno");
  if (persona.apoderado) roles.push("apoderado");

  return {
    ...persona,
    tiene_cuenta: Boolean(persona.usuario),
    activo: persona.usuario ? persona.usuario.activo : null,
    especialidad: persona.docente ? persona.docente.especialidad : null,
    roles,
  };
}

export async function getUsuarios() {
  const personas = await personaRepository.find({
    relations: relationsCompletas,
    order: { id: "ASC" },
  });

  return personas.map(formatearPersonaConRoles);
}

export async function getUsuarioById(id) {
  const persona = await personaRepository.findOne({
    where: { id },
    relations: relationsCompletas,
  });

  return formatearPersonaConRoles(persona);
}

export async function getUsuarioByEmail(email) {
  const persona = await personaRepository.findOne({
    where: { email },
    relations: relationsCompletas,
  });

  return formatearPersonaConRoles(persona);
}

export async function getUsuarioByRut(rut) {
  const rutNorm = normalizarRut(rut);
  if (!rutNorm) return null;
  const persona = await personaRepository.findOne({
    where: { rut: rutNorm },
    relations: relationsCompletas,
  });

  return formatearPersonaConRoles(persona);
}

export async function getUsuarioForLogin(rutInput) {
  if (!rutInput) return null;
  const rawRut = rutInput.trim();
  const formattedRut = normalizarRut(rawRut);
  const clean = rawRut.replace(/\./g, "").replace(/-/g, "").toUpperCase();

  const query = usuarioRepository
    .createQueryBuilder("usuario")
    .leftJoinAndSelect("usuario.persona", "persona")
    .leftJoinAndSelect("persona.administrador", "admin")
    .leftJoinAndSelect("persona.docente", "docente")
    .leftJoinAndSelect("persona.alumno", "alumno")
    .where(
      "persona.rut = :rawRut OR persona.rut = :formattedRut OR persona.rut = :clean",
      { rawRut, formattedRut, clean },
    );

  return await query.getOne();
}

export async function upsertCuentaUsuario(idPersona, password, activo = undefined) {
  let usuario = await usuarioRepository.findOne({ where: { id_persona: idPersona } });
  const tienePassword = Boolean(password && String(password).trim() !== "");

  if (usuario) {
    if (activo !== undefined) usuario.activo = activo;
    if (tienePassword) {
      usuario.password = await bcrypt.hash(String(password).trim(), 10);
    }
    return await usuarioRepository.save(usuario);
  }

  if (tienePassword || activo !== undefined) {
    const rawPassword = tienePassword ? String(password).trim() : "123456";
    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    return await usuarioRepository.save(
      usuarioRepository.create({
        id_persona: idPersona,
        password: hashedPassword,
        activo: activo !== undefined ? activo : true,
      }),
    );
  }

  return null;
}

export async function createUsuario(data) {
  const personaGuardada = data.id_persona
    ? await getPersonaFromService(data.id_persona)
    : await findOrCreatePersona(data);

  if (!personaGuardada) {
    throw new Error("No se pudo obtener o crear la persona para el usuario.");
  }

  if (data.password && data.password.trim() !== "") {
    await upsertCuentaUsuario(
      personaGuardada.id,
      data.password,
      data.activo !== undefined ? data.activo : true,
    );
  }

  const roles = normalizarRoles(data.roles);

  if (roles.includes("admin")) {
    await adminRepository.save(adminRepository.create({ id_persona: personaGuardada.id }));
  }
  if (roles.includes("docente")) {
    await docenteRepository.save(
      docenteRepository.create({
        id_persona: personaGuardada.id,
        especialidad: data.especialidad ? data.especialidad.trim() : null,
      }),
    );
  }
  if (roles.includes("alumno")) {
    await alumnoRepository.save(
      alumnoRepository.create({
        id_persona: personaGuardada.id,
        estado: data.estado || "Matriculado",
        fecha_ingreso: data.fecha_ingreso || new Date().toISOString().split("T")[0],
      }),
    );
  }
  if (roles.includes("apoderado")) {
    await apoderadoRepository.save(apoderadoRepository.create({ id_persona: personaGuardada.id }));
  }

  return await getUsuarioById(personaGuardada.id);
}

export async function updateUsuario(idPersona, data) {
  const persona = await personaRepository.findOne({
    where: { id: idPersona },
    relations: relationsCompletas,
  });

  if (!persona) {
    throw new Error("Usuario no encontrado");
  }

  await updatePersonaService(idPersona, data);

  if (data.activo !== undefined || (data.password && data.password.trim() !== "") || data.crear_cuenta) {
    await upsertCuentaUsuario(idPersona, data.password, data.activo);
  }

  if (persona.alumno && data.estado !== undefined) {
    persona.alumno.estado = data.estado;
    await alumnoRepository.save(persona.alumno);
  }

  if (data.roles !== undefined) {
    const roles = normalizarRoles(data.roles);

    if (roles.includes("admin") && !persona.administrador) {
      await adminRepository.save(adminRepository.create({ id_persona: idPersona }));
    } else if (!roles.includes("admin") && persona.administrador) {
      await adminRepository.delete({ id_persona: idPersona });
    }

    if (roles.includes("docente") && !persona.docente) {
      await docenteRepository.save(
        docenteRepository.create({
          id_persona: idPersona,
          especialidad: data.especialidad ? data.especialidad.trim() : null,
        }),
      );
    } else if (roles.includes("docente") && persona.docente && data.especialidad !== undefined) {
      persona.docente.especialidad = data.especialidad ? data.especialidad.trim() : null;
      await docenteRepository.save(persona.docente);
    } else if (!roles.includes("docente") && persona.docente) {
      const doc = await docenteRepository.findOne({
        where: { id_persona: idPersona },
        relations: { cursos: true, agrupaciones: true },
      });
      if (doc && ((doc.cursos && doc.cursos.length > 0) || (doc.agrupaciones && doc.agrupaciones.length > 0))) {
        const error = new Error("No se puede quitar el rol de docente porque tiene registros asociados.");
        error.statusCode = 409;
        throw error;
      }
      await docenteRepository.delete({ id_persona: idPersona });
    }

    if (roles.includes("alumno") && !persona.alumno) {
      await alumnoRepository.save(
        alumnoRepository.create({
          id_persona: idPersona,
          estado: data.estado || "Matriculado",
        }),
      );
    } else if (!roles.includes("alumno") && persona.alumno) {
      const alu = await alumnoRepository.findOne({
        where: { id_persona: idPersona },
        relations: { inscripciones: true, matriculas: true, prestamos: true },
      });
      if (
        alu &&
        ((alu.inscripciones && alu.inscripciones.length > 0) ||
          (alu.matriculas && alu.matriculas.length > 0) ||
          (alu.prestamos && alu.prestamos.length > 0))
      ) {
        const error = new Error("No se puede quitar el rol de alumno porque tiene registros asociados.");
        error.statusCode = 409;
        throw error;
      }
      await alumnoRepository.delete({ id_persona: idPersona });
    }

    if (roles.includes("apoderado") && !persona.apoderado) {
      await apoderadoRepository.save(apoderadoRepository.create({ id_persona: idPersona }));
    } else if (!roles.includes("apoderado") && persona.apoderado) {
      const apod = await apoderadoRepository.findOne({
        where: { id_persona: idPersona },
        relations: { alumnos: true },
      });
      if (apod && apod.alumnos && apod.alumnos.length > 0) {
        const error = new Error("No se puede quitar el rol de apoderado porque tiene registros asociados.");
        error.statusCode = 409;
        throw error;
      }
      await apoderadoRepository.delete({ id_persona: idPersona });
    }
  }

  return await getUsuarioById(idPersona);
}

export async function deleteUsuario(idPersona) {
  // Al eliminar la persona, las tablas asociadas con CASCADE se eliminan
  return await deletePersonaService(idPersona);
}

function normalizarRoles(roles) {
  if (!roles || !Array.isArray(roles)) return [];
  return roles
    .map((r) => {
      if (typeof r === "string") return r.toLowerCase().trim();
      if (r && r.nombre) return r.nombre.toLowerCase().trim();
      return "";
    })
    .filter(Boolean);
}
