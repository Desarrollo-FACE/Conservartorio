import { AppDataSource } from "../config/configDB.js";
import { PrestamoAlumno } from "../models/prestamo_alumno.model.js";
import { Alumno } from "../models/alumno.model.js";
import { Instrumento } from "../models/instrumento.model.js";

const prestamoRepository = AppDataSource.getRepository(PrestamoAlumno);
const alumnoRepository = AppDataSource.getRepository(Alumno);
const instrumentoRepository = AppDataSource.getRepository(Instrumento);

const relationsPrestamo = {
  alumno: {
    persona: true,
    inscripciones: {
      curso: {
        instrumento: true,
      },
    },
  },
  instrumento: true,
};

function enrichPrestamo(p) {
  if (!p) return null;
  let cursoAsociado = null;
  const inscripciones = p.alumno?.inscripciones || [];
  if (inscripciones.length > 0) {
    const instId = p.id_instrumento || p.instrumento?.id;
    const instNom = p.instrumento?.nombre || "";
    const match = inscripciones.find((ins) => {
      const c = ins.curso;
      if (!c) return false;
      if (instId && (c.id_instrumento === instId || c.instrumento?.id === instId)) return true;
      if (instNom && c.nombre && c.nombre.toLowerCase().includes(instNom.toLowerCase())) return true;
      return false;
    });
    cursoAsociado = match ? match.curso : inscripciones[0].curso;
  }

  return {
    ...p,
    curso: cursoAsociado,
  };
}

export async function getPrestamos() {
  const prestamos = await prestamoRepository.find({
    relations: relationsPrestamo,
    order: {
      created_at: "DESC",
    },
  });
  return prestamos.map(enrichPrestamo);
}

export async function getPrestamoById(idPrestamo) {
  const prestamo = await prestamoRepository.findOne({
    where: { id: idPrestamo },
    relations: relationsPrestamo,
  });
  return enrichPrestamo(prestamo);
}

export async function getPrestamosByAlumno(idAlumno) {
  let prestamos = await prestamoRepository.find({
    where: { id_alumno: idAlumno },
    relations: relationsPrestamo,
    order: {
      created_at: "DESC",
    },
  });

  if (prestamos.length === 0) {
    const alumno = await alumnoRepository.findOne({ where: { id_persona: idAlumno } });
    if (alumno) {
      prestamos = await prestamoRepository.find({
        where: { id_alumno: alumno.id },
        relations: relationsPrestamo,
        order: {
          created_at: "DESC",
        },
      });
    }
  }

  return prestamos.map(enrichPrestamo);
}

export async function createPrestamo(data) {
  const alumno = await alumnoRepository.findOne({ where: { id: data.id_alumno } });
  if (!alumno) {
    throw new Error("El alumno no existe para asociar el préstamo.");
  }

  let idInstrumento = data.id_instrumento;
  if (!idInstrumento && data.instrumento) {
    if (typeof data.instrumento === "number") {
      idInstrumento = data.instrumento;
    } else if (typeof data.instrumento === "string") {
      const inst = await instrumentoRepository.findOne({
        where: { nombre: data.instrumento.trim() },
      });
      if (inst) idInstrumento = inst.id;
    }
  }

  if (!idInstrumento) {
    throw new Error("Debe seleccionar un instrumento válido del catálogo.");
  }

  const newPrestamo = prestamoRepository.create({
    id_alumno: data.id_alumno,
    id_instrumento: idInstrumento,
    fecha_prestamo: data.fecha_prestamo || new Date().toISOString().split("T")[0],
    fecha_devolucion: data.fecha_devolucion || null,
    estado: data.estado || "Prestado",
  });

  const guardado = await prestamoRepository.save(newPrestamo);
  return await getPrestamoById(guardado.id);
}

export async function updatePrestamo(idPrestamo, data) {
  const prestamo = await prestamoRepository.findOne({
    where: { id: idPrestamo },
  });

  if (!prestamo) {
    throw new Error("Préstamo no encontrado");
  }

  if (data.id_alumno !== undefined) prestamo.id_alumno = data.id_alumno;
  if (data.id_instrumento !== undefined) prestamo.id_instrumento = data.id_instrumento;
  if (data.fecha_prestamo !== undefined) prestamo.fecha_prestamo = data.fecha_prestamo;
  if (data.fecha_devolucion !== undefined) prestamo.fecha_devolucion = data.fecha_devolucion || null;
  if (data.estado !== undefined) prestamo.estado = data.estado;

  await prestamoRepository.save(prestamo);
  return await getPrestamoById(idPrestamo);
}

export async function deletePrestamo(idPrestamo) {
  const prestamo = await prestamoRepository.findOne({ where: { id: idPrestamo } });
  if (!prestamo) {
    const error = new Error("Préstamo no encontrado.");
    error.statusCode = 404;
    throw error;
  }

  if (prestamo.estado === "Prestado" || prestamo.estado === "Deudor") {
    const error = new Error("No se puede eliminar el préstamo porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await prestamoRepository.delete(idPrestamo);
  return true;
}
