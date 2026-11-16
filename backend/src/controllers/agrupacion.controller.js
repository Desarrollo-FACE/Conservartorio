import {
  getAgrupaciones,
  getAgrupacionById,
  createAgrupacion,
  updateAgrupacion,
  deleteAgrupacion,
  getIntegrantesAgrupacion,
} from "../services/agrupacion.service.js";
import {
  agrupacionValidation,
  agrupacionUpdateValidation,
} from "../validations/agrupacion.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetAgrupaciones(req, res) {
  try {
    const agrupaciones = await getAgrupaciones();
    return handleSuccess(res, 200, "Agrupaciones obtenidas.", agrupaciones);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener agrupaciones.", error.message);
  }
}

export async function handleGetAgrupacion(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const agrupacion = await getAgrupacionById(id);
    if (!agrupacion) return handleErrorClient(res, 404, "Agrupación no encontrada.");
    return handleSuccess(res, 200, "Agrupación obtenida.", agrupacion);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener agrupación.", error.message);
  }
}

export async function handleCreateAgrupacion(req, res) {
  try {
    const { error, value } = agrupacionValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos de la agrupación.", details);
    }

    const nueva = await createAgrupacion(value);
    return handleSuccess(res, 201, "Agrupación creada exitosamente.", nueva);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleUpdateAgrupacion(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const { error, value } = agrupacionUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const actualizada = await updateAgrupacion(id, value);
    return handleSuccess(res, 200, "Agrupación actualizada.", actualizada);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleDeleteAgrupacion(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    await deleteAgrupacion(id);
    return handleSuccess(res, 200, "Agrupación eliminada.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar la agrupación porque tiene registros asociados.");
    }
    const status = error.statusCode || 400;
    return handleErrorClient(res, status, error.message);
  }
}

export async function handleGetIntegrantes(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  const year = req.query.year ? parseInt(req.query.year, 10) : null;
  const periodo = req.query.periodo ? parseInt(req.query.periodo, 10) : null;

  try {
    const integrantes = await getIntegrantesAgrupacion(id, year, periodo);
    return handleSuccess(res, 200, "Integrantes de la agrupación obtenidos.", integrantes);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener integrantes.", error.message);
  }
}
