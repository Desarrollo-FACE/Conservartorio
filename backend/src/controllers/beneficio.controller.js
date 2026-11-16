import {
  getBeneficios,
  getBeneficioById,
  createBeneficio,
  updateBeneficio,
  deleteBeneficio,
} from "../services/beneficio.service.js";
import {
  beneficioValidation,
  beneficioUpdateValidation,
} from "../validations/beneficio.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetBeneficios(req, res) {
  try {
    const beneficios = await getBeneficios();
    return handleSuccess(res, 200, "Beneficios obtenidos.", beneficios);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener beneficios.", error.message);
  }
}

export async function handleGetBeneficio(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const beneficio = await getBeneficioById(id);
    if (!beneficio) return handleErrorClient(res, 404, "Beneficio no encontrado.");
    return handleSuccess(res, 200, "Beneficio obtenido.", beneficio);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener beneficio.", error.message);
  }
}

export async function handleCreateBeneficio(req, res) {
  try {
    const { error, value } = beneficioValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos del beneficio.", details);
    }

    const nuevo = await createBeneficio(value);
    return handleSuccess(res, 201, "Beneficio creado exitosamente.", nuevo);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleUpdateBeneficio(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const { error, value } = beneficioUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const actualizado = await updateBeneficio(id, value);
    return handleSuccess(res, 200, "Beneficio actualizado.", actualizado);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleDeleteBeneficio(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    await deleteBeneficio(id);
    return handleSuccess(res, 200, "Beneficio eliminado.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar el beneficio porque tiene registros asociados.");
    }
    const status = error.statusCode || 400;
    return handleErrorClient(res, status, error.message);
  }
}
