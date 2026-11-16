import {
  getAlumnos,
  getAlumnoById,
  getAlumnoByRut,
  createAlumno,
  updateAlumno,
  deleteAlumno,
} from "../services/alumno.service.js";
import {
  alumnoValidation,
  alumnoUpdateValidation,
} from "../validations/alumno.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetAlumnos(req, res) {
  try {
    const filtros = {
      estado: req.query.estado || null,
      buscar: req.query.buscar || null,
    };
    const alumnos = await getAlumnos(filtros);
    return handleSuccess(res, 200, "Alumnos obtenidos.", alumnos);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener alumnos.", error.message);
  }
}

export async function handleGetAlumno(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const alumno = await getAlumnoById(id);
    if (!alumno) return handleErrorClient(res, 404, "Alumno no encontrado.");
    return handleSuccess(res, 200, "Alumno obtenido.", alumno);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener alumno.", error.message);
  }
}

export async function handleGetAlumnoByRut(req, res) {
  const { rut } = req.params;
  if (!rut) return handleErrorClient(res, 400, "RUT es requerido.");

  try {
    const alumno = await getAlumnoByRut(rut);
    if (!alumno) return handleErrorClient(res, 404, "Alumno no encontrado con ese RUT.");
    return handleSuccess(res, 200, "Alumno obtenido.", alumno);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al buscar alumno.", error.message);
  }
}

export async function handleCreateAlumno(req, res) {
  try {
    const { error, value } = alumnoValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos del alumno.", details);
    }

    const nuevo = await createAlumno(value);
    return handleSuccess(res, 201, "Alumno creado exitosamente.", nuevo);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al crear alumno.", error.message);
  }
}

export async function handleUpdateAlumno(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    const { error, value } = alumnoUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const actualizado = await updateAlumno(id, value);
    return handleSuccess(res, 200, "Alumno actualizado.", actualizado);
  } catch (error) {
    return handleErrorClient(res, 400, error.message);
  }
}

export async function handleDeleteAlumno(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID inválido.");

  try {
    await deleteAlumno(id);
    return handleSuccess(res, 200, "Alumno eliminado.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar el alumno porque tiene registros asociados.");
    }
    const status = error.statusCode || 400;
    return handleErrorClient(res, status, error.message);
  }
}
