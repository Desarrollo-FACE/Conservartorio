import {
  getPersonas,
  getPersonaById,
  getPersonaByRut,
  createPersona,
  updatePersona,
  deletePersona,
} from "../services/persona.service.js";
import {
  personaBaseValidation,
  personaUpdateBaseValidation,
} from "../validations/persona.validation.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleGetPersonas(req, res) {
  try {
    const filtros = {
      buscar: req.query.buscar || null,
    };
    const personas = await getPersonas(filtros);
    return handleSuccess(res, 200, "Personas obtenidas correctamente.", personas);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener personas.", error.message);
  }
}

export async function handleGetPersona(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de persona inválido.");

  try {
    const persona = await getPersonaById(id);
    if (!persona) return handleErrorClient(res, 404, "Persona no encontrada.");
    return handleSuccess(res, 200, "Persona obtenida correctamente.", persona);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al obtener la persona.", error.message);
  }
}

export async function handleGetPersonaByRut(req, res) {
  const { rut } = req.params;
  if (!rut) return handleErrorClient(res, 400, "RUT es requerido.");

  try {
    const persona = await getPersonaByRut(rut);
    if (!persona) return handleErrorClient(res, 404, "Persona no encontrada con ese RUT.");
    return handleSuccess(res, 200, "Persona encontrada correctamente.", persona);
  } catch (error) {
    return handleErrorServer(res, 500, "Error al buscar persona por RUT.", error.message);
  }
}

export async function handleCreatePersona(req, res) {
  try {
    const { error, value } = personaBaseValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos de la persona.", details);
    }

    if (value.rut) {
      const existente = await getPersonaByRut(value.rut);
      if (existente) {
        return handleErrorClient(res, 409, "Ya existe una persona registrada con ese RUT.");
      }
    }

    const nueva = await createPersona(value);
    return handleSuccess(res, 201, "Persona creada exitosamente.", nueva);
  } catch (error) {
    if (error.code === "23505") {
      return handleErrorClient(res, 409, "Ya existe una persona con ese RUT o Email.");
    }
    return handleErrorServer(res, 500, "Error al crear la persona.", error.message);
  }
}

export async function handleUpdatePersona(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de persona inválido.");

  try {
    const { error, value } = personaUpdateBaseValidation.validate(req.body, { abortEarly: false });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.context.key,
        message: d.message.replace(/['"]/g, ""),
      }));
      return handleErrorClient(res, 400, "Error de validación en datos a actualizar.", details);
    }

    const actualizada = await updatePersona(id, value);
    return handleSuccess(res, 200, "Datos biográficos de la persona actualizados.", actualizada);
  } catch (error) {
    if (error.message === "Persona no encontrada.") {
      return handleErrorClient(res, 404, error.message);
    }
    if (error.code === "23505") {
      return handleErrorClient(res, 409, "El RUT o Email ya está en uso por otra persona.");
    }
    return handleErrorServer(res, 500, "Error al actualizar la persona.", error.message);
  }
}

export async function handleDeletePersona(req, res) {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return handleErrorClient(res, 400, "ID de persona inválido.");

  try {
    // Protección: no eliminar a sí mismo
    if (req.usuario?.id_persona === id) {
      return handleErrorClient(res, 403, "No puedes eliminar tu propia persona.");
    }

    await deletePersona(id);
    return handleSuccess(res, 200, "Persona y sus perfiles asociados eliminados correctamente.");
  } catch (error) {
    if (error.statusCode === 409 || error.code === "23503") {
      return handleErrorClient(res, 409, error.message || "No se puede eliminar la persona porque tiene registros asociados.");
    }
    if (error.message === "Persona no encontrada." || error.statusCode === 404) {
      return handleErrorClient(res, 404, error.message);
    }
    return handleErrorServer(res, 500, "Error al eliminar la persona.", error.message);
  }
}

