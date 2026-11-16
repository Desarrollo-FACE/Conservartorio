import {
  getMatriculas,
  getMatriculaById,
  getMatriculasByAlumno,
  createMatricula,
  updateMatricula,
  deleteMatricula,
} from "../services/matricula.service.js";
import {
  matriculaValidation,
  matriculaUpdateValidation,
} from "../validations/matricula.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetMatriculas(req, res) {
  try {
    const matriculas = await getMatriculas();
    return handleSuccess(
      res,
      200,
      "Matrículas obtenidas correctamente.",
      matriculas,
    );
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener las matrículas.",
      error.message,
    );
  }
}

export async function handleGetMatricula(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de matrícula inválido.");

  try {
    const matricula = await getMatriculaById(id);
    if (!matricula) {
      return handleErrorClient(res, 404, "Matrícula no encontrada.");
    }
    return handleSuccess(res, 200, "Matrícula obtenida.", matricula);
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener la matrícula.",
      error.message,
    );
  }
}

export async function handleGetMatriculasByAlumno(req, res) {
  const idAlumno = parseInt(req.params.idAlumno, 10);
  if (isNaN(idAlumno)) return handleErrorClient(res, 400, "ID de alumno inválido.");

  try {
    const matriculas = await getMatriculasByAlumno(idAlumno);
    return handleSuccess(
      res,
      200,
      "Matrículas del alumno obtenidas.",
      matriculas,
    );
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener las matrículas del alumno.",
      error.message,
    );
  }
}

export async function handleCreateMatricula(req, res) {
  try {
    const { error, value } = matriculaValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en la matrícula.", details);
    }

    const nuevaMatricula = await createMatricula(value);
    return handleSuccess(
      res,
      201,
      "Matrícula registrada correctamente.",
      nuevaMatricula,
    );
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al registrar la matrícula.",
      error.message,
    );
  }
}

export async function handleUpdateMatricula(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de matrícula inválido.");

  try {
    const { error, value } = matriculaUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const matriculaActualizada = await updateMatricula(id, value);
    return handleSuccess(
      res,
      200,
      "Matrícula actualizada correctamente.",
      matriculaActualizada,
    );
  } catch (error) {
    if (error.message === "Matrícula no encontrada") {
      return handleErrorClient(res, 404, error.message);
    }
    return handleErrorServer(
      res,
      500,
      "Error al actualizar la matrícula.",
      error.message,
    );
  }
}

export async function handleDeleteMatricula(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de matrícula inválido.");

  try {
    await deleteMatricula(id);
    return handleSuccess(res, 200, "Matrícula eliminada correctamente.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(
        res,
        409,
        error.message || "No se puede eliminar la matrícula porque tiene registros asociados.",
      );
    }
    if (error.statusCode === 404 || error.message === "Matrícula no encontrada.") {
      return handleErrorClient(res, 404, error.message);
    }
    return handleErrorServer(
      res,
      500,
      "Error al eliminar la matrícula.",
      error.message,
    );
  }
}
