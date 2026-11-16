import { AppDataSource } from "../config/configDB.js";
import { Agrupacion } from "../models/agrupacion.model.js";
import { MatriculaAgrupacion } from "../models/matricula_agrupacion.model.js";

const agrupacionRepository = AppDataSource.getRepository(Agrupacion);
const matriculaAgrupacionRepo = AppDataSource.getRepository(MatriculaAgrupacion);

export async function getAgrupaciones() {
  return await agrupacionRepository.find({
    relations: {
      docente: {
        persona: true,
      },
    },
    order: { nombre: "ASC" },
  });
}

export async function getAgrupacionById(id) {
  return await agrupacionRepository.findOne({
    where: { id },
    relations: {
      docente: {
        persona: true,
      },
      matriculas: {
        matricula: {
          alumno: {
            persona: true,
          },
        },
      },
    },
  });
}

export async function getAgrupacionByNombre(nombre) {
  if (!nombre) return null;
  return await agrupacionRepository.findOne({
    where: { nombre: nombre.trim() },
    relations: {
      docente: {
        persona: true,
      },
    },
  });
}

export async function createAgrupacion(data) {
  const nombreLimpio = data.nombre.trim();
  const existente = await getAgrupacionByNombre(nombreLimpio);
  if (existente) {
    throw new Error(`La agrupación '${nombreLimpio}' ya existe.`);
  }

  const nueva = agrupacionRepository.create({
    nombre: nombreLimpio,
    descripcion: data.descripcion ? data.descripcion.trim() : null,
    id_docente: data.id_docente || null,
    activa: data.activa !== undefined ? Boolean(data.activa) : true,
  });

  const guardada = await agrupacionRepository.save(nueva);
  return await getAgrupacionById(guardada.id);
}

export async function updateAgrupacion(id, data) {
  const agrupacion = await agrupacionRepository.findOne({ where: { id } });
  if (!agrupacion) {
    throw new Error("Agrupación no encontrada.");
  }

  if (data.nombre) {
    const nombreLimpio = data.nombre.trim();
    const existente = await getAgrupacionByNombre(nombreLimpio);
    if (existente && existente.id !== id) {
      throw new Error(`Ya existe otra agrupación con el nombre '${nombreLimpio}'.`);
    }
    agrupacion.nombre = nombreLimpio;
  }

  if (data.descripcion !== undefined) agrupacion.descripcion = data.descripcion ? data.descripcion.trim() : null;
  if (data.id_docente !== undefined) agrupacion.id_docente = data.id_docente || null;
  if (data.activa !== undefined) agrupacion.activa = Boolean(data.activa);

  await agrupacionRepository.save(agrupacion);
  return await getAgrupacionById(id);
}

export async function deleteAgrupacion(id) {
  const agrupacion = await getAgrupacionById(id);
  if (!agrupacion) {
    const error = new Error("Agrupación no encontrada.");
    error.statusCode = 404;
    throw error;
  }

  if (agrupacion.matriculas && agrupacion.matriculas.length > 0) {
    const error = new Error("No se puede eliminar la agrupación porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await agrupacionRepository.delete(id);
  return true;
}

export async function getIntegrantesAgrupacion(idAgrupacion, year = null, periodo = null) {
  const qb = matriculaAgrupacionRepo
    .createQueryBuilder("ma")
    .innerJoinAndSelect("ma.matricula", "matricula")
    .innerJoinAndSelect("matricula.alumno", "alumno")
    .innerJoinAndSelect("alumno.persona", "persona")
    .where("ma.id_agrupacion = :idAgrupacion", { idAgrupacion });

  if (year) {
    qb.andWhere("matricula.year = :year", { year });
  }
  if (periodo) {
    qb.andWhere("matricula.periodo = :periodo", { periodo });
  }

  const resultados = await qb.getMany();
  return resultados.map((r) => ({
    id_alumno: r.matricula.alumno.id,
    rut: r.matricula.alumno.persona.rut,
    nombres: r.matricula.alumno.persona.nombres,
    apellido_paterno: r.matricula.alumno.persona.apellido_paterno,
    apellido_materno: r.matricula.alumno.persona.apellido_materno,
    year: r.matricula.year,
    periodo: r.matricula.periodo,
  }));
}

