import {
  getInstrumentos,
  getInstrumentoById,
  createInstrumento,
  updateInstrumento,
  deleteInstrumento,
} from "../services/instrumento.service.js";
import {
  instrumentoValidation,
  instrumentoUpdateValidation,
} from "../validations/instrumento.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetInstrumentos(req, res) {
  try {
    const instrumentos = await getInstrumentos();
    return handleSuccess(res, 200, "Instrumentos obtenidos.", instrumentos);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener instrumentos.", error.message);
  }
}

export async function handleGetInstrumento(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const instrumento = await getInstrumentoById(id);
    if (!instrumento) return handleErrorClient(res, 404, "Instrumento no encontrado.");
    return handleSuccess(res, 200, "Instrumento obtenido.", instrumento);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener instrumento.", error.message);
  }
}

export async function handleCreateInstrumento(req, res) {
  try {
    const { error, value } = instrumentoValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos del instrumento.", details);
    }

    const nuevo = await createInstrumento(value);
    return handleSuccess(res, 201, "Instrumento creado exitosamente.", nuevo);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleUpdateInstrumento(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const { error, value } = instrumentoUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const actualizado = await updateInstrumento(id, value);
    return handleSuccess(res, 200, "Instrumento actualizado.", actualizado);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleDeleteInstrumento(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    await deleteInstrumento(id);
    return handleSuccess(res, 200, "Instrumento eliminado.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar el instrumento porque tiene registros asociados.");
    }
    const status = error.statusCode || 400;
    return handleErrorClient(res, status, error.message);
  }
}
