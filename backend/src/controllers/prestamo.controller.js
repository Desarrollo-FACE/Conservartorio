import {
  getPrestamos,
  getPrestamoById,
  getPrestamosByAlumno,
  createPrestamo,
  updatePrestamo,
  deletePrestamo,
} from "../services/prestamo.service.js";
import {
  prestamoValidation,
  prestamoUpdateValidation,
} from "../validations/prestamo.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetPrestamos(req, res) {
  try {
    const prestamos = await getPrestamos();
    return handleSuccess(
      res,
      200,
      "Préstamos obtenidos correctamente.",
      prestamos,
    );
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener los préstamos.",
      error.message,
    );
  }
}

export async function handleGetPrestamo(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de préstamo inválido.");

  try {
    const prestamo = await getPrestamoById(id);
    if (!prestamo) {
      return handleErrorClient(res, 404, "Préstamo no encontrado.");
    }
    return handleSuccess(res, 200, "Préstamo obtenido.", prestamo);
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener el préstamo.",
      error.message,
    );
  }
}

export async function handleGetPrestamosByAlumno(req, res) {
  const idAlumno = parseInt(req.params.idAlumno, 10);
  if (isNaN(idAlumno)) return handleErrorClient(res, 400, "ID de alumno inválido.");

  try {
    const prestamos = await getPrestamosByAlumno(idAlumno);
    return handleSuccess(
      res,
      200,
      "Préstamos del alumno obtenidos.",
      prestamos,
    );
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener los préstamos del alumno.",
      error.message,
    );
  }
}

export async function handleCreatePrestamo(req, res) {
  try {
    const { error, value } = prestamoValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos del préstamo.", details);
    }

    const nuevoPrestamo = await createPrestamo(value);
    return handleSuccess(
      res,
      201,
      "Préstamo registrado correctamente.",
      nuevoPrestamo,
    );
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al registrar el préstamo.",
      error.message,
    );
  }
}

export async function handleUpdatePrestamo(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de préstamo inválido.");

  try {
    const { error, value } = prestamoUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const prestamoActualizado = await updatePrestamo(id, value);
    return handleSuccess(
      res,
      200,
      "Préstamo actualizado correctamente.",
      prestamoActualizado,
    );
  } catch (error) {
    if (error.message === "Préstamo no encontrado") {
      return handleErrorClient(res, 404, error.message);
    }
    return handleErrorServer(
      res,
      500,
      "Error al actualizar el préstamo.",
      error.message,
    );
  }
}

export async function handleDeletePrestamo(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de préstamo inválido.");

  try {
    await deletePrestamo(id);
    return handleSuccess(res, 200, "Préstamo eliminado correctamente.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(
        res,
        409,
        error.message || "No se puede eliminar el préstamo porque tiene registros asociados.",
      );
    }
    if (error.statusCode === 404 || error.message === "Préstamo no encontrado.") {
      return handleErrorClient(res, 404, error.message);
    }
    return handleErrorServer(
      res,
      500,
      "Error al eliminar el préstamo.",
      error.message,
    );
  }
}
