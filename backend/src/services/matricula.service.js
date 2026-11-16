import { AppDataSource } from "../config/configDB.js";
import { MatriculaAlumno } from "../models/matricula_alumno.model.js";
import { Alumno } from "../models/alumno.model.js";
import { MatriculaAgrupacion } from "../models/matricula_agrupacion.model.js";

const matriculaRepository = AppDataSource.getRepository(MatriculaAlumno);
const alumnoRepository = AppDataSource.getRepository(Alumno);
const matriculaAgrupacionRepo = AppDataSource.getRepository(MatriculaAgrupacion);

const relationsMatricula = {
  alumno: {
    persona: true,
    inscripciones: {
      curso: true,
    },
    prestamos: {
      instrumento: true,
    },
  },
  beneficio: true,
  agrupaciones: {
    agrupacion: true,
  },
};

export async function getMatriculas() {
  return await matriculaRepository.find({
    relations: relationsMatricula,
    order: {
      year: "DESC",
      periodo: "DESC",
      id: "DESC",
    },
  });
}

export async function getMatriculaById(idMatricula) {
  return await matriculaRepository.findOne({
    where: { id: idMatricula },
    relations: relationsMatricula,
  });
}

export async function getMatriculasByAlumno(idAlumno) {
  return await matriculaRepository.find({
    where: { id_alumno: idAlumno },
    relations: relationsMatricula,
    order: {
      year: "DESC",
      periodo: "DESC",
    },
  });
}

export async function createMatricula(data) {
  const alumno = await alumnoRepository.findOne({ where: { id: data.id_alumno } });
  if (!alumno) {
    throw new Error("El alumno no existe para asociar la matrícula.");
  }

  const currentYear = new Date().getFullYear();
  const year = data.year !== undefined ? Number(data.year) : currentYear;
  const periodo = data.periodo !== undefined ? Number(data.periodo) : 1;

  // Verificar restricción única (id_alumno, year, periodo)
  const existente = await matriculaRepository.findOne({
    where: { id_alumno: data.id_alumno, year, periodo },
  });
  if (existente) {
    throw new Error(`El alumno ya posee matrícula registrada para el periodo ${year}-${periodo}.`);
  }

  const newMatricula = matriculaRepository.create({
    id_alumno: data.id_alumno,
    id_beneficio: data.id_beneficio || null,
    porcentaje: data.porcentaje !== undefined ? Number(data.porcentaje) : 0,
    monto: data.monto !== undefined ? Number(data.monto) : 0,
    meses_totales: data.meses_totales !== undefined ? Number(data.meses_totales) : 10,
    meses_pagados: data.meses_pagados !== undefined ? Number(data.meses_pagados) : 0,
    year,
    periodo,
  });

  const guardada = await matriculaRepository.save(newMatricula);

  if (data.id_agrupacion) {
    await matriculaAgrupacionRepo.save(
      matriculaAgrupacionRepo.create({
        id_matricula: guardada.id,
        id_agrupacion: data.id_agrupacion,
      }),
    );
  }

  return await getMatriculaById(guardada.id);
}

export async function updateMatricula(idMatricula, data) {
  const matricula = await matriculaRepository.findOne({
    where: { id: idMatricula },
  });

  if (!matricula) {
    throw new Error("Matrícula no encontrada");
  }

  if (data.id_alumno !== undefined) matricula.id_alumno = data.id_alumno;
  if (data.id_beneficio !== undefined) matricula.id_beneficio = data.id_beneficio || null;
  if (data.porcentaje !== undefined) matricula.porcentaje = Number(data.porcentaje);
  if (data.monto !== undefined) matricula.monto = Number(data.monto);
  if (data.meses_totales !== undefined) matricula.meses_totales = Number(data.meses_totales);
  if (data.meses_pagados !== undefined) matricula.meses_pagados = Number(data.meses_pagados);
  if (data.year !== undefined) matricula.year = Number(data.year);
  if (data.periodo !== undefined) matricula.periodo = Number(data.periodo);

  await matriculaRepository.save(matricula);

  if (data.id_agrupacion !== undefined) {
    await matriculaAgrupacionRepo.delete({ id_matricula: idMatricula });
    if (data.id_agrupacion) {
      await matriculaAgrupacionRepo.save(
        matriculaAgrupacionRepo.create({
          id_matricula: idMatricula,
          id_agrupacion: data.id_agrupacion,
        }),
      );
    }
  }

  return await getMatriculaById(idMatricula);
}

export async function deleteMatricula(idMatricula) {
  const matricula = await matriculaRepository.findOne({
    where: { id: idMatricula },
    relations: { agrupaciones: true },
  });

  if (!matricula) {
    const error = new Error("Matrícula no encontrada.");
    error.statusCode = 404;
    throw error;
  }

  const tienePagos = Boolean(matricula.meses_pagados && matricula.meses_pagados > 0);
  const tieneAgrupaciones = matricula.agrupaciones && matricula.agrupaciones.length > 0;

  if (tienePagos || tieneAgrupaciones) {
    const error = new Error("No se puede eliminar la matrícula porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await matriculaRepository.delete(idMatricula);
  return true;
}
