import {
  getCursos,
  getCursoById,
  createCurso,
  updateCurso,
  deleteCurso,
  inscribirAlumno,
  actualizarNota,
  retirarAlumno,
} from "../services/curso.service.js";
import {
  cursoValidation,
  cursoUpdateValidation,
  actualizarNotaValidation,
} from "../validations/curso.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetCursos(req, res) {
  try {
    const esAdmin = req.usuario.roles.includes("admin");
    const idPersonaLogueada = req.usuario.id_persona;

    const cursos = await getCursos(esAdmin, idPersonaLogueada);
    return handleSuccess(res, 200, "Cursos obtenidos correctamente.", cursos);
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener los cursos.",
      error.message,
    );
  }
}

export async function handleGetCurso(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de curso inválido.");

  try {
    const curso = await getCursoById(id);
    if (!curso) return handleErrorClient(res, 404, "Curso no encontrado.");
    return handleSuccess(res, 200, "Curso obtenido.", curso);
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al obtener el curso.",
      error.message,
    );
  }
}

export async function handleCreateCurso(req, res) {
  try {
    const { error, value } = cursoValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos del curso.", details);
    }

    const newCurso = await createCurso(value);
    return handleSuccess(res, 201, "Curso creado correctamente.", newCurso);
  } catch (error) {
    if (error.code === "23505") {
      return handleErrorClient(res, 409, "Ya existe un curso con ese código.");
    }
    return handleErrorServer(
      res,
      500,
      "Error al crear el curso.",
      error.message,
    );
  }
}

export async function handleUpdateCurso(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de curso inválido.");

  try {
    const { error, value } = cursoUpdateValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const updatedCurso = await updateCurso(id, value);
    return handleSuccess(
      res,
      200,
      "Curso actualizado correctamente.",
      updatedCurso,
    );
  } catch (error) {
    if (error.message === "Curso no encontrado") {
      return handleErrorClient(res, 404, error.message);
    }
    if (error.code === "23505") {
      return handleErrorClient(
        res,
        409,
        "Ya existe otro curso con ese código.",
      );
    }
    return handleErrorServer(
      res,
      500,
      "Error al actualizar el curso.",
      error.message,
    );
  }
}

export async function handleDeleteCurso(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de curso inválido.");

  try {
    const curso = await getCursoById(id);
    if (!curso) return handleErrorClient(res, 404, "Curso no encontrado.");

    await deleteCurso(id);
    return handleSuccess(res, 200, "Curso eliminado correctamente.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(
        res,
        409,
        error.message || "No se puede eliminar el curso porque tiene registros asociados.",
      );
    }
    return handleErrorServer(
      res,
      500,
      "Error al eliminar el curso.",
      error.message,
    );
  }
}

export async function handleInscribirAlumno(req, res) {
  const idCurso = parseInt(req.params.idCurso, 10);
  const idAlumno = parseInt(req.params.idAlumno, 10);

  if (isNaN(idCurso) || isNaN(idAlumno)) {
    return handleErrorClient(res, 400, "IDs inválidos.");
  }

  try {
    const inscripcion = await inscribirAlumno(idCurso, idAlumno);
    return handleSuccess(
      res,
      201,
      "Alumno inscrito correctamente.",
      inscripcion,
    );
  } catch (error) {
    if (error.message.includes("ya está inscrito")) {
      return handleErrorClient(res, 409, error.message);
    }
    if (error.message.includes("no puede ser inscrito como alumno")) {
      return handleErrorClient(res, 403, error.message);
    }
    return handleErrorServer(
      res,
      500,
      "Error al inscribir alumno.",
      error.message,
    );
  }
}

export async function handleActualizarNota(req, res) {
  const idCurso = parseInt(req.params.idCurso, 10);
  const idAlumno = parseInt(req.params.idAlumno, 10);

  if (isNaN(idCurso) || isNaN(idAlumno)) {
    return handleErrorClient(res, 400, "IDs inválidos.");
  }

  try {
    // Si es docente (y no admin), validar que el curso le corresponda
    if (!req.usuario.roles.includes("admin")) {
      const curso = await getCursoById(idCurso);
      if (!curso || curso.id_docente !== req.usuario.id_docente) {
        return handleErrorClient(
          res,
          403,
          "No tienes permisos para calificar un curso que no dictas.",
        );
      }
    }

    const { error, value } = actualizarNotaValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en nota/asistencia.", details);
    }

    const inscripcion = await actualizarNota(idCurso, idAlumno, value);
    return handleSuccess(
      res,
      200,
      "Nota/Estado actualizado correctamente.",
      inscripcion,
    );
  } catch (error) {
    if (error.message.includes("no está inscrito")) {
      return handleErrorClient(res, 404, error.message);
    }
    return handleErrorServer(
      res,
      500,
      "Error al actualizar la inscripción.",
      error.message,
    );
  }
}

export async function handleRetirarAlumno(req, res) {
  const idCurso = parseInt(req.params.idCurso, 10);
  const idAlumno = parseInt(req.params.idAlumno, 10);

  if (isNaN(idCurso) || isNaN(idAlumno)) {
    return handleErrorClient(res, 400, "IDs inválidos.");
  }

  try {
    await retirarAlumno(idCurso, idAlumno);
    return handleSuccess(res, 200, "Alumno retirado del curso correctamente.");
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error al retirar alumno del curso.",
      error.message,
    );
  }
}
