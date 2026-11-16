import {
  getApoderados,
  getApoderadoById,
  createApoderado,
  vincularApoderadoAlumno,
  desvincularApoderadoAlumno,
} from "../services/apoderado.service.js";
import {
  apoderadoValidation,
  vincularApoderadoValidation,
} from "../validations/apoderado.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetApoderados(req, res) {
  try {
    const apoderados = await getApoderados();
    return handleSuccess(res, 200, "Apoderados obtenidos correctamente.", apoderados);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener apoderados.", error.message);
  }
}

export async function handleGetApoderado(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const apoderado = await getApoderadoById(id);
    if (!apoderado) return handleErrorClient(res, 404, "Apoderado no encontrado.");
    return handleSuccess(res, 200, "Apoderado obtenido correctamente.", apoderado);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener apoderado.", error.message);
  }
}

export async function handleCreateApoderado(req, res) {
  try {
    const { error, value } = apoderadoValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos del apoderado.", details);
    }

    const nuevo = await createApoderado(value);
    return handleSuccess(res, 201, "Apoderado creado exitosamente.", nuevo);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al crear apoderado.", error.message);
  }
}

export async function handleVincularApoderado(req, res) {
  try {
    const { error, value } = vincularApoderadoValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación al vincular apoderado.", details);
    }

    const vinculo = await vincularApoderadoAlumno(
      value.id_apoderado,
      value.id_alumno,
      value.parentesco,
    );
    return handleSuccess(res, 200, "Apoderado vinculado al alumno correctamente.", vinculo);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al vincular apoderado.", error.message);
  }
}

export async function handleDesvincularApoderado(req, res) {
  const idApoderado = parseInt(req.params.idApoderado, 10);
  const idAlumno = parseInt(req.params.idAlumno, 10);

  if (isNaN(idApoderado) || isNaN(idAlumno)) {
    return handleErrorClient(res, 400, "IDs de apoderado y alumno deben ser números.");
  }

  try {
    await desvincularApoderadoAlumno(idApoderado, idAlumno);
    return handleSuccess(res, 200, "Apoderado desvinculado correctamente del alumno.");
  } catch (error) {
    return handleErrorServer(res, 500, "Error al desvincular apoderado.", error.message);
  }
}

