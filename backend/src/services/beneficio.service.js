import { AppDataSource } from "../config/configDB.js";
import { Beneficio } from "../models/beneficio.model.js";

const beneficioRepository = AppDataSource.getRepository(Beneficio);

export async function getBeneficios() {
  return await beneficioRepository.find({
    order: { nombre: "ASC" },
  });
}

export async function getBeneficioById(id) {
  return await beneficioRepository.findOne({
    where: { id },
    relations: {
      matriculas: true,
    },
  });
}

export async function getBeneficioByNombre(nombre) {
  if (!nombre) return null;
  return await beneficioRepository.findOne({
    where: { nombre: nombre.trim() },
  });
}

export async function createBeneficio(data) {
  const nombreLimpio = data.nombre.trim();
  const existente = await getBeneficioByNombre(nombreLimpio);
  if (existente) {
    throw new Error(`El beneficio '${nombreLimpio}' ya existe.`);
  }

  const nuevo = beneficioRepository.create({
    nombre: nombreLimpio,
  });

  return await beneficioRepository.save(nuevo);
}

export async function updateBeneficio(id, data) {
  const beneficio = await beneficioRepository.findOne({ where: { id } });
  if (!beneficio) {
    throw new Error("Beneficio no encontrado.");
  }

  if (data.nombre) {
    const nombreLimpio = data.nombre.trim();
    const existente = await getBeneficioByNombre(nombreLimpio);
    if (existente && existente.id !== id) {
      throw new Error(`Ya existe otro beneficio con el nombre '${nombreLimpio}'.`);
    }
    beneficio.nombre = nombreLimpio;
  }

  return await beneficioRepository.save(beneficio);
}

export async function deleteBeneficio(id) {
  const beneficio = await getBeneficioById(id);
  if (!beneficio) {
    const error = new Error("Beneficio no encontrado.");
    error.statusCode = 404;
    throw error;
  }

  if (beneficio.matriculas && beneficio.matriculas.length > 0) {
    const error = new Error("No se puede eliminar el beneficio porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await beneficioRepository.delete(id);
  return true;
}

