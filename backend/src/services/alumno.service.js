import { AppDataSource } from "../config/configDB.js";
import { Alumno } from "../models/alumno.model.js";
import {
  findOrCreatePersona,
  updatePersona,
  getPersonaById,
} from "./persona.service.js";

const alumnoRepository = AppDataSource.getRepository(Alumno);

const relationsAlumnoCompleto = {
  persona: true,
  apoderados: {
    apoderado: {
      persona: true,
    },
  },
  matriculas: {
    beneficio: true,
    agrupaciones: {
      agrupacion: true,
    },
  },
  prestamos: {
    instrumento: true,
  },
  inscripciones: {
    curso: {
      instrumento: true,
      docente: {
        persona: true,
      },
    },
  },
};

export async function getAlumnos(filtros = {}) {
  const qb = alumnoRepository
    .createQueryBuilder("alumno")
    .innerJoinAndSelect("alumno.persona", "persona")
    .leftJoinAndSelect("alumno.apoderados", "apoderadosAlumnos")
    .leftJoinAndSelect("apoderadosAlumnos.apoderado", "apoderado")
    .leftJoinAndSelect("apoderado.persona", "personaApoderado")
    .leftJoinAndSelect("alumno.matriculas", "matriculas")
    .leftJoinAndSelect("matriculas.beneficio", "beneficio")
    .leftJoinAndSelect("matriculas.agrupaciones", "matriculasAgrupaciones")
    .leftJoinAndSelect("matriculasAgrupaciones.agrupacion", "agrupacion")
    .leftJoinAndSelect("alumno.prestamos", "prestamos")
    .leftJoinAndSelect("prestamos.instrumento", "instrumento")
    .leftJoinAndSelect("alumno.inscripciones", "inscripciones")
    .leftJoinAndSelect("inscripciones.curso", "curso")
    .leftJoinAndSelect("curso.instrumento", "cursoInstrumento")
    .orderBy("persona.apellido_paterno", "ASC");

  if (filtros.estado) {
    qb.andWhere("alumno.estado = :estado", { estado: filtros.estado });
  }

  if (filtros.buscar) {
    qb.andWhere(
      "(persona.nombres ILIKE :b OR persona.apellido_paterno ILIKE :b OR persona.apellido_materno ILIKE :b OR persona.rut ILIKE :b)",
      { b: `%${filtros.buscar}%` },
    );
  }

  return await qb.getMany();
}

export async function getAlumnoById(id) {
  return await alumnoRepository.findOne({
    where: { id },
    relations: relationsAlumnoCompleto,
  });
}

export async function getAlumnoByRut(rut) {
  if (!rut) return null;
  const alumno = await alumnoRepository
    .createQueryBuilder("alumno")
    .innerJoin("alumno.persona", "persona")
    .where("persona.rut = :rut", { rut: rut.trim() })
    .getOne();
  if (!alumno) return null;
  return await getAlumnoById(alumno.id);
}

export async function createAlumno(data) {
  const persona = data.id_persona
    ? await getPersonaById(data.id_persona)
    : await findOrCreatePersona(data);

  if (!persona) {
    throw new Error("No se pudo obtener o crear la persona para el alumno.");
  }

  const nuevoAlumno = alumnoRepository.create({
    id_persona: persona.id,
    fecha_ingreso: data.fecha_ingreso || new Date().toISOString().split("T")[0],
    fecha_retiro: data.fecha_retiro || null,
    estado: data.estado || "Matriculado",
  });

  const alumnoGuardado = await alumnoRepository.save(nuevoAlumno);
  return await getAlumnoById(alumnoGuardado.id);
}

export async function updateAlumno(id, data) {
  const alumno = await alumnoRepository.findOne({
    where: { id },
    relations: { persona: true },
  });

  if (!alumno) {
    throw new Error("Alumno no encontrado.");
  }

  if (data.estado !== undefined) alumno.estado = data.estado;
  if (data.fecha_ingreso !== undefined) alumno.fecha_ingreso = data.fecha_ingreso;
  if (data.fecha_retiro !== undefined) alumno.fecha_retiro = data.fecha_retiro || null;
  await alumnoRepository.save(alumno);

  await updatePersona(alumno.id_persona, data);

  return await getAlumnoById(id);
}

export async function deleteAlumno(id) {
  const alumno = await alumnoRepository.findOne({
    where: { id },
    relations: {
      inscripciones: true,
      matriculas: true,
      prestamos: true,
      apoderados: true,
    },
  });

  if (!alumno) {
    const error = new Error("Alumno no encontrado.");
    error.statusCode = 404;
    throw error;
  }

  const tieneInscripciones = alumno.inscripciones && alumno.inscripciones.length > 0;
  const tieneMatriculas = alumno.matriculas && alumno.matriculas.length > 0;
  const tienePrestamos = alumno.prestamos && alumno.prestamos.length > 0;
  const tieneApoderados = alumno.apoderados && alumno.apoderados.length > 0;

  if (tieneInscripciones || tieneMatriculas || tienePrestamos || tieneApoderados) {
    const error = new Error("No se puede eliminar el alumno porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await alumnoRepository.delete(id);
  return true;
}

