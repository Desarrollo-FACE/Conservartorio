import {
  getDocentes,
  getDocenteById,
  createDocente,
  updateDocente,
  deleteDocente,
} from "../services/docente.service.js";
import {
  docenteValidation,
  docenteUpdateValidation,
} from "../validations/docente.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetDocentes(req, res) {
  try {
    const docentes = await getDocentes();
    return handleSuccess(res, 200, "Docentes obtenidos.", docentes);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener docentes.", error.message);
  }
}

export async function handleGetDocente(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const docente = await getDocenteById(id);
    if (!docente) return handleErrorClient(res, 404, "Docente no encontrado.");
    return handleSuccess(res, 200, "Docente obtenido.", docente);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener docente.", error.message);
  }
}

export async function handleCreateDocente(req, res) {
  try {
    const { error, value } = docenteValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos del docente.", details);
    }

    const nuevo = await createDocente(value);
    return handleSuccess(res, 201, "Docente creado exitosamente.", nuevo);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al crear docente.", error.message);
  }
}

export async function handleUpdateDocente(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const { error, value } = docenteUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const actualizado = await updateDocente(id, value);
    return handleSuccess(res, 200, "Docente actualizado.", actualizado);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleDeleteDocente(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    await deleteDocente(id);
    return handleSuccess(res, 200, "Docente eliminado.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar el docente porque tiene registros asociados.");
    }
    const status = error.statusCode || 400;
    return handleErrorClient(res, status, error.message);
  }
}
