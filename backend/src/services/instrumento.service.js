import { AppDataSource } from "../config/configDB.js";
import { Instrumento } from "../models/instrumento.model.js";

const instrumentoRepository = AppDataSource.getRepository(Instrumento);

export async function getInstrumentos() {
  return await instrumentoRepository.find({
    order: { nombre: "ASC" },
  });
}

export async function getInstrumentoById(id) {
  return await instrumentoRepository.findOne({
    where: { id },
    relations: {
      cursos: true,
      prestamos: true,
    },
  });
}

export async function getInstrumentoByNombre(nombre) {
  if (!nombre) return null;
  return await instrumentoRepository.findOne({
    where: { nombre: nombre.trim() },
  });
}

export async function createInstrumento(data) {
  const nombreLimpio = data.nombre.trim();
  const existente = await getInstrumentoByNombre(nombreLimpio);
  if (existente) {
    throw new Error(`El instrumento '${nombreLimpio}' ya existe en el catálogo.`);
  }

  const nuevo = instrumentoRepository.create({
    nombre: nombreLimpio,
    descripcion: data.descripcion ? data.descripcion.trim() : null,
  });

  return await instrumentoRepository.save(nuevo);
}

export async function updateInstrumento(id, data) {
  const instrumento = await instrumentoRepository.findOne({ where: { id } });
  if (!instrumento) {
    throw new Error("Instrumento no encontrado.");
  }

  if (data.nombre) {
    const nombreLimpio = data.nombre.trim();
    const existente = await getInstrumentoByNombre(nombreLimpio);
    if (existente && existente.id !== id) {
      throw new Error(`Ya existe otro instrumento con el nombre '${nombreLimpio}'.`);
    }
    instrumento.nombre = nombreLimpio;
  }

  if (data.descripcion !== undefined) {
    instrumento.descripcion = data.descripcion ? data.descripcion.trim() : null;
  }

  return await instrumentoRepository.save(instrumento);
}

export async function deleteInstrumento(id) {
  const instrumento = await getInstrumentoById(id);
  if (!instrumento) {
    const error = new Error("Instrumento no encontrado.");
    error.statusCode = 404;
    throw error;
  }

  if (
    (instrumento.cursos && instrumento.cursos.length > 0) ||
    (instrumento.prestamos && instrumento.prestamos.length > 0)
  ) {
    const error = new Error("No se puede eliminar el instrumento porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await instrumentoRepository.delete(id);
  return true;
}

