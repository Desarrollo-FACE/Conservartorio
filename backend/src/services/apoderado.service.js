import { AppDataSource } from "../config/configDB.js";
import { Apoderado } from "../models/apoderado.model.js";
import { ApoderadoAlumno } from "../models/apoderado_alumno.model.js";
import { Alumno } from "../models/alumno.model.js";
import {
  findOrCreatePersona,
  getPersonaById as getPersonaFromService,
} from "./persona.service.js";

const apoderadoRepository = AppDataSource.getRepository(Apoderado);
const apoderadoAlumnoRepo = AppDataSource.getRepository(ApoderadoAlumno);
const alumnoRepository = AppDataSource.getRepository(Alumno);

export async function getApoderados() {
  return await apoderadoRepository.find({
    relations: {
      persona: true,
      alumnos: {
        alumno: {
          persona: true,
        },
      },
    },
    order: { id: "ASC" },
  });
}

export async function getApoderadoById(id) {
  return await apoderadoRepository.findOne({
    where: { id },
    relations: {
      persona: true,
      alumnos: {
        alumno: {
          persona: true,
        },
      },
    },
  });
}

export async function createApoderado(data) {
  let idPersona = data.id_persona;

  if (!idPersona) {
    const persona = await findOrCreatePersona(data);
    idPersona = persona.id;
  }

  let apoderado = await apoderadoRepository.findOne({ where: { id_persona: idPersona } });
  if (!apoderado) {
    const nuevo = apoderadoRepository.create({ id_persona: idPersona });
    apoderado = await apoderadoRepository.save(nuevo);
  }

  // Vincular a alumno si se especifica
  if (data.id_alumno) {
    await vincularApoderadoAlumno(
      apoderado.id,
      data.id_alumno,
      data.parentesco || "Tutor",
    );
  }

  return await getApoderadoById(apoderado.id);
}

export async function vincularApoderadoAlumno(idApoderado, idAlumnoOrPersona, parentesco = "Tutor") {
  let idAlumno = idAlumnoOrPersona;
  let alumno = await alumnoRepository.findOne({ where: { id: idAlumnoOrPersona } });
  if (!alumno) {
    alumno = await alumnoRepository.findOne({ where: { id_persona: idAlumnoOrPersona } });
    if (alumno) idAlumno = alumno.id;
  }

  const existente = await apoderadoAlumnoRepo.findOne({
    where: { id_apoderado: idApoderado, id_alumno: idAlumno },
  });

  if (existente) {
    existente.parentesco = parentesco;
    return await apoderadoAlumnoRepo.save(existente);
  }

  const vinculo = apoderadoAlumnoRepo.create({
    id_apoderado: idApoderado,
    id_alumno: idAlumno,
    parentesco,
  });

  return await apoderadoAlumnoRepo.save(vinculo);
}

export async function desvincularApoderadoAlumno(idApoderado, idAlumnoOrPersona) {
  let idAlumno = idAlumnoOrPersona;
  let alumno = await alumnoRepository.findOne({ where: { id: idAlumnoOrPersona } });
  if (!alumno) {
    alumno = await alumnoRepository.findOne({ where: { id_persona: idAlumnoOrPersona } });
    if (alumno) idAlumno = alumno.id;
  }

  await apoderadoAlumnoRepo.delete({
    id_apoderado: idApoderado,
    id_alumno: idAlumno,
  });
  return true;
}

