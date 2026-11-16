import {
  getUsuarios,
  getUsuarioById,
  getUsuarioByRut,
  getUsuarioByEmail,
  createUsuario,
  deleteUsuario,
  updateUsuario,
} from "../services/usuario.service.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";
import {
  usuarioValidation,
  usuarioUpdateValidation,
} from "../validations/usuario.validation.js";

function esRolAdmin(r) {
  if (!r) return false;
  if (typeof r === "string") return r.toLowerCase() === "admin";
  return false;
}

export async function handleGetUsuarios(req, res) {
  try {
    const usuarios = await getUsuarios();
    return handleSuccess(
      res,
      200,
      "Usuarios obtenidos correctamente.",
      usuarios,
    );
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error interno al obtener los usuarios.",
      error.message,
    );
  }
}

export async function handleGetUsuario(req, res) {
  const { id } = req.params;
  const idUsuario = parseInt(id, 10);

  if (isNaN(idUsuario)) {
    return handleErrorClient(res, 400, "El ID del usuario debe ser un número.");
  }

  try {
    const usuario = await getUsuarioById(idUsuario);

    if (!usuario) {
      return handleErrorClient(res, 404, "Usuario no encontrado.");
    }

    return handleSuccess(res, 200, "Usuario obtenido correctamente.", usuario);
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error interno al obtener el usuario.",
      error.message,
    );
  }
}

export async function handleCreateUsuario(req, res) {
  const usuarioData = req.body;

  try {
    const { error, value } = usuarioValidation.validate(usuarioData, {
      abortEarly: false,
    });
    if (error) {
      const errorDetails = error.details.map((detail) => ({
        field: detail.context.key,
        message: detail.message.replace(/['"]/g, ""),
      }));

      return handleErrorClient(
        res,
        400,
        "Error de validación en los datos.",
        errorDetails,
      );
    }

    if (value.roles && value.roles.some(esRolAdmin)) {
      return handleErrorClient(
        res,
        403,
        "Seguridad: No se puede asignar el rol 'Admin' a un usuario nuevo.",
      );
    }

    const conflictos = [];
    const promesas = [];

    if (value.email) {
      promesas.push(
        getUsuarioByEmail(value.email).then((resultado) => ({
          campo: "email",
          resultado,
        })),
      );
    }

    if (value.rut) {
      promesas.push(
        getUsuarioByRut(value.rut).then((resultado) => ({
          campo: "rut",
          resultado,
        })),
      );
    }

    const verificaciones = await Promise.all(promesas);

    verificaciones.forEach(({ campo, resultado }) => {
      if (resultado) {
        conflictos.push({
          field: campo,
          message: `Ya existe un usuario con ese ${campo}.`,
        });
      }
    });

    if (conflictos.length > 0) {
      return handleErrorClient(
        res,
        409,
        "Error de conflicto en los datos.",
        conflictos,
      );
    }

    const newUsuario = await createUsuario(value);
    delete newUsuario.password;

    return handleSuccess(res, 201, "Usuario creado correctamente.", newUsuario);
  } catch (error) {
    return handleErrorServer(
      res,
      500,
      "Error interno al crear el usuario.",
      error.message,
    );
  }
}

export async function handleDeleteUsuario(req, res) {
  const { id } = req.params;
  const idUsuarioTarget = parseInt(id, 10);
  const idPersonaAdminLogueado = req.usuario?.id_persona || req.usuario?.id;

  if (isNaN(idUsuarioTarget)) {
    return handleErrorClient(res, 400, "El ID del usuario debe ser un número.");
  }

  try {
    if (idUsuarioTarget === idPersonaAdminLogueado) {
      return handleErrorClient(res, 403, "No puedes eliminarte a ti mismo.");
    }

    const usuario = await getUsuarioById(idUsuarioTarget);

    if (!usuario) {
      return handleErrorClient(res, 404, "Usuario no encontrado.");
    }

    if (usuario.email === "admin@admin.com") {
      return handleErrorClient(
        res,
        403,
        "No está permitido eliminar al administrador principal del sistema.",
      );
    }

    await deleteUsuario(idUsuarioTarget);

    return handleSuccess(res, 200, "Usuario eliminado correctamente.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar el usuario porque tiene registros asociados.");
    }
    return handleErrorServer(
      res,
      500,
      "Error interno al eliminar el usuario.",
      error.message,
    );
  }
}

export async function handleUpdateUsuario(req, res) {
  const { id } = req.params;
  const idUsuarioTarget = parseInt(id, 10);
  const usuarioData = req.body;

  if (isNaN(idUsuarioTarget)) {
    return handleErrorClient(res, 400, "El ID del usuario debe ser un número.");
  }

  try {
    const { error, value } = usuarioUpdateValidation.validate(usuarioData, {
      abortEarly: false,
    });

    if (error) {
      const errorDetails = error.details.map((detail) => ({
        field: detail.context.key,
        message: detail.message.replace(/['"]/g, ""),
      }));

      return handleErrorClient(
        res,
        400,
        "Error de validación en los datos.",
        errorDetails,
      );
    }

    const usuarioTarget = await getUsuarioById(idUsuarioTarget);

    if (!usuarioTarget) {
      return handleErrorClient(res, 404, "Usuario no encontrado.");
    }

    if (value.roles) {
      const intentaAsignarAdmin = value.roles.some(esRolAdmin);
      const esAdminPrincipal = usuarioTarget.email === "admin@admin.com";

      if (esAdminPrincipal && !intentaAsignarAdmin) {
        return handleErrorClient(
          res,
          403,
          "No puedes quitarle el rol 'Admin' al administrador principal.",
        );
      }

      if (!esAdminPrincipal && intentaAsignarAdmin) {
        return handleErrorClient(
          res,
          403,
          "No está permitido otorgar el rol 'Admin' a otros usuarios.",
        );
      }
    }

    const conflictos = [];
    const promises = [];

    if (value.email) {
      promises.push(
        getUsuarioByEmail(value.email).then((resultado) => ({
          campo: "email",
          resultado,
        })),
      );
    }

    if (value.rut) {
      promises.push(
        getUsuarioByRut(value.rut).then((resultado) => ({
          campo: "rut",
          resultado,
        })),
      );
    }

    const comprobaciones = await Promise.all(promises);

    comprobaciones.forEach(({ campo, resultado }) => {
      if (resultado && resultado.id !== idUsuarioTarget) {
        conflictos.push({
          field: campo,
          message: `Ya existe un usuario con ese ${campo}.`,
        });
      }
    });

    if (conflictos.length > 0) {
      return handleErrorClient(
        res,
        409,
        "Error de conflicto en los datos.",
        conflictos,
      );
    }

    const updatedUsuario = await updateUsuario(idUsuarioTarget, value);
    delete updatedUsuario.password;

    return handleSuccess(
      res,
      200,
      "Usuario actualizado correctamente.",
      updatedUsuario,
    );
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar el usuario porque tiene registros asociados.");
    }
    return handleErrorServer(
      res,
      500,
      "Error interno al actualizar el usuario.",
      error.message,
    );
  }
}
