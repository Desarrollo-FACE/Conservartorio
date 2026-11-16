import { AppDataSource } from "../config/configDB.js";
import { Docente } from "../models/docente.model.js";
import {
  findOrCreatePersona,
  updatePersona,
  getPersonaById,
} from "./persona.service.js";
import { upsertCuentaUsuario } from "./usuario.service.js";

const docenteRepository = AppDataSource.getRepository(Docente);

const relationsDocenteCompleto = {
  persona: true,
  cursos: {
    instrumento: true,
    inscripciones: true,
  },
  agrupaciones: true,
};

export async function getDocentes() {
  return await docenteRepository.find({
    relations: relationsDocenteCompleto,
    order: { id: "ASC" },
  });
}

export async function getDocenteById(id) {
  return await docenteRepository.findOne({
    where: { id },
    relations: relationsDocenteCompleto,
  });
}

export async function getDocenteByPersonaId(idPersona) {
  return await docenteRepository.findOne({
    where: { id_persona: idPersona },
    relations: relationsDocenteCompleto,
  });
}

export async function createDocente(data) {
  const persona = data.id_persona
    ? await getPersonaById(data.id_persona)
    : await findOrCreatePersona(data);

  if (!persona) {
    throw new Error("No se pudo obtener o crear la persona para el docente.");
  }

  if (data.password) {
    await upsertCuentaUsuario(persona.id, data.password);
  }

  let docente = await docenteRepository.findOne({
    where: { id_persona: persona.id },
  });

  if (!docente) {
    docente = docenteRepository.create({
      id_persona: persona.id,
      especialidad: data.especialidad ? data.especialidad.trim() : null,
    });
    docente = await docenteRepository.save(docente);
  } else if (data.especialidad !== undefined) {
    docente.especialidad = data.especialidad ? data.especialidad.trim() : null;
    docente = await docenteRepository.save(docente);
  }

  return await getDocenteById(docente.id);
}

export async function updateDocente(id, data) {
  const docente = await docenteRepository.findOne({
    where: { id },
    relations: { persona: true },
  });

  if (!docente) {
    throw new Error("Docente no encontrado.");
  }

  await updatePersona(docente.id_persona, data);

  if (data.especialidad !== undefined) {
    docente.especialidad = data.especialidad ? data.especialidad.trim() : null;
    await docenteRepository.save(docente);
  }

  if (data.password) {
    await upsertCuentaUsuario(docente.id_persona, data.password);
  }

  return await getDocenteById(id);
}

export async function deleteDocente(id) {
  const docente = await getDocenteById(id);
  if (!docente) {
    const error = new Error("Docente no encontrado.");
    error.statusCode = 404;
    throw error;
  }

  if (
    (docente.cursos && docente.cursos.length > 0) ||
    (docente.agrupaciones && docente.agrupaciones.length > 0)
  ) {
    const error = new Error("No se puede eliminar el docente porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await docenteRepository.delete(id);
  return true;
}

