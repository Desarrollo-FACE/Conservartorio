import { AppDataSource } from "../config/configDB.js";
import { Persona } from "../models/persona.model.js";
import { normalizarRut } from "../validations/rut.helper.js";

export const personaRepository = AppDataSource.getRepository(Persona);

export function normalizarTelefono(val) {
  if (val === undefined || val === null) return null;
  const primeraParte = String(val).split(/[\/,;]/)[0];
  const limpio = primeraParte.replace(/[\s\-\(\)\.]/g, "").trim();
  if (!limpio) return null;
  return limpio.length > 12 ? limpio.slice(-12) : limpio;
}

const relationsCompletas = {
  usuario: true,
  administrador: true,
  docente: {
    cursos: true,
    agrupaciones: true,
  },
  alumno: {
    matriculas: true,
    prestamos: true,
    inscripciones: true,
  },
  apoderado: {
    alumnos: {
      alumno: true,
    },
  },
};

export async function getPersonas(filtros = {}) {
  const qb = personaRepository
    .createQueryBuilder("persona")
    .leftJoinAndSelect("persona.usuario", "usuario")
    .leftJoinAndSelect("persona.administrador", "administrador")
    .leftJoinAndSelect("persona.docente", "docente")
    .leftJoinAndSelect("persona.alumno", "alumno")
    .leftJoinAndSelect("persona.apoderado", "apoderado")
    .orderBy("persona.apellido_paterno", "ASC");

  if (filtros.buscar) {
    qb.andWhere(
      "(persona.nombres ILIKE :b OR persona.apellido_paterno ILIKE :b OR persona.apellido_materno ILIKE :b OR persona.rut ILIKE :b OR persona.email ILIKE :b)",
      { b: `%${filtros.buscar}%` },
    );
  }

  return await qb.getMany();
}

export async function getPersonaById(id) {
  return await personaRepository.findOne({
    where: { id },
    relations: relationsCompletas,
  });
}

export async function getPersonaByRut(rut) {
  const rutNorm = normalizarRut(rut);
  if (!rutNorm) return null;
  return await personaRepository.findOne({
    where: { rut: rutNorm },
    relations: relationsCompletas,
  });
}

export async function getPersonaByEmail(email) {
  if (!email) return null;
  return await personaRepository.findOne({
    where: { email: email.trim().toLowerCase() },
    relations: relationsCompletas,
  });
}

export async function createPersona(data) {
  const nuevaPersona = personaRepository.create({
    rut: normalizarRut(data.rut),
    nombres: data.nombres.trim(),
    apellido_paterno: data.apellido_paterno ? data.apellido_paterno.trim() : null,
    apellido_materno: data.apellido_materno ? data.apellido_materno.trim() : null,
    email: data.email ? data.email.trim().toLowerCase() : null,
    telefono: normalizarTelefono(data.telefono),
    direccion: data.direccion ? data.direccion.trim() : null,
    fecha_nacimiento: data.fecha_nacimiento || null,
    nacionalidad: data.nacionalidad ? data.nacionalidad.trim() : "Chilena",
  });

  return await personaRepository.save(nuevaPersona);
}

export async function updatePersona(id, data) {
  const persona = await personaRepository.findOne({ where: { id } });
  if (!persona) {
    throw new Error("Persona no encontrada.");
  }

  if (data.nombres !== undefined) persona.nombres = data.nombres.trim();
  if (data.apellido_paterno !== undefined) persona.apellido_paterno = data.apellido_paterno ? data.apellido_paterno.trim() : null;
  if (data.apellido_materno !== undefined) persona.apellido_materno = data.apellido_materno ? data.apellido_materno.trim() : null;
  if (data.rut !== undefined) persona.rut = normalizarRut(data.rut);
  if (data.email !== undefined) persona.email = data.email ? data.email.trim().toLowerCase() : null;
  if (data.telefono !== undefined) persona.telefono = normalizarTelefono(data.telefono);
  if (data.direccion !== undefined) persona.direccion = data.direccion ? data.direccion.trim() : null;
  if (data.fecha_nacimiento !== undefined) persona.fecha_nacimiento = data.fecha_nacimiento || null;
  if (data.nacionalidad !== undefined) persona.nacionalidad = data.nacionalidad ? data.nacionalidad.trim() : null;

  return await personaRepository.save(persona);
}

export async function deletePersona(id) {
  const persona = await personaRepository.findOne({
    where: { id },
    relations: {
      alumno: {
        inscripciones: true,
        matriculas: true,
        prestamos: true,
      },
      docente: {
        cursos: true,
        agrupaciones: true,
      },
      apoderado: {
        alumnos: true,
      },
    },
  });

  if (!persona) {
    const error = new Error("Persona no encontrada.");
    error.statusCode = 404;
    throw error;
  }

  if (persona.alumno) {
    const tieneInscripciones = persona.alumno.inscripciones?.length > 0;
    const tieneMatriculas = persona.alumno.matriculas?.length > 0;
    const tienePrestamos = persona.alumno.prestamos?.length > 0;
    if (tieneInscripciones || tieneMatriculas || tienePrestamos) {
      const error = new Error("No se puede eliminar el usuario porque tiene registros asociados.");
      error.statusCode = 409;
      throw error;
    }
  }

  if (persona.docente) {
    if (persona.docente.cursos?.length > 0 || persona.docente.agrupaciones?.length > 0) {
      const error = new Error("No se puede eliminar el usuario porque tiene registros asociados.");
      error.statusCode = 409;
      throw error;
    }
  }

  if (persona.apoderado) {
    if (persona.apoderado.alumnos?.length > 0) {
      const error = new Error("No se puede eliminar el usuario porque tiene registros asociados.");
      error.statusCode = 409;
      throw error;
    }
  }

  await personaRepository.delete(id);
  return true;
}

/**
 * Busca una persona existente por RUT (o email) o crea una nueva si no existe.
 * Ideal para cargas masivas y evitar duplicados de personas que tienen múltiples roles.
 */
export async function findOrCreatePersona(data) {
  let existente = null;

  if (data.rut) {
    existente = await getPersonaByRut(data.rut);
  } else if (data.email) {
    existente = await getPersonaByEmail(data.email);
  }

  if (existente) {
    let cambios = false;
    const telLimpio = normalizarTelefono(data.telefono);
    if (telLimpio && !existente.telefono) {
      existente.telefono = telLimpio;
      cambios = true;
    }
    if (data.direccion && !existente.direccion) {
      existente.direccion = data.direccion.trim();
      cambios = true;
    }
    if (cambios) await personaRepository.save(existente);
    return existente;
  }

  return await createPersona(data);
}

