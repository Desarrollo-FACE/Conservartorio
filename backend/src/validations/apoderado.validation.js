import Joi from "joi";
import { personaUpdateBaseValidation } from "./persona.validation.js";
import { validateRut } from "./rut.helper.js";

function requeridoSiNuevaPersona(schemaBase, mensajeObligatorio) {
  return Joi.when("id_persona", {
    is: Joi.exist().not(null, ""),
    then: schemaBase.optional(),
    otherwise: schemaBase.required().messages({
      "any.required": mensajeObligatorio,
      "string.empty": mensajeObligatorio,
    }),
  });
}

const camposPropiosApoderado = Joi.object({
  id_persona: Joi.number().integer().positive().allow(null, ""),

  rut: requeridoSiNuevaPersona(
    Joi.string().trim().max(12).custom(validateRut, "RUT validation").messages({
      "string.max": "El RUT debe tener como máximo 12 caracteres.",
    }),
    "El RUT del apoderado es obligatorio si no se especifica una persona existente.",
  ),

  nombres: requeridoSiNuevaPersona(
    Joi.string().trim().max(64).messages({
      "string.max": "Los nombres deben tener como máximo 64 caracteres.",
    }),
    "Los nombres del apoderado son obligatorios si no se especifica una persona existente.",
  ),

  apellido_paterno: requeridoSiNuevaPersona(
    Joi.string().trim().max(64).messages({
      "string.max": "El apellido paterno debe tener como máximo 64 caracteres.",
    }),
    "El apellido paterno del apoderado es obligatorio si no se especifica una persona existente.",
  ),

  apellido_materno: requeridoSiNuevaPersona(
    Joi.string().trim().max(64).messages({
      "string.max": "El apellido materno debe tener como máximo 64 caracteres.",
    }),
    "El apellido materno del apoderado es obligatorio si no se especifica una persona existente.",
  ),

  email: requeridoSiNuevaPersona(
    Joi.string().trim().email({ tlds: { allow: false } }).max(64).messages({
      "string.email": "El email debe tener un formato válido.",
      "string.max": "El email debe tener como máximo 64 caracteres.",
    }),
    "El email del apoderado es obligatorio si no se especifica una persona existente.",
  ),

  id_alumno: Joi.number().integer().positive().allow(null, ""),

  parentesco: Joi.string()
    .trim()
    .max(32)
    .default("Tutor")
    .messages({
      "string.empty": "El parentesco no puede estar vacío.",
      "string.max": "El parentesco debe tener como máximo 32 caracteres.",
    }),
});

export const apoderadoValidation = personaUpdateBaseValidation.concat(camposPropiosApoderado);

export const vincularApoderadoValidation = Joi.object({
  id_apoderado: Joi.number().integer().positive().required().messages({
    "any.required": "El ID del apoderado es obligatorio.",
  }),
  id_alumno: Joi.number().integer().positive().required().messages({
    "any.required": "El ID del alumno es obligatorio.",
  }),
  parentesco: Joi.string()
    .trim()
    .max(32)
    .default("Tutor")
    .messages({
      "string.empty": "El parentesco no puede estar vacío.",
      "string.max": "El parentesco debe tener como máximo 32 caracteres.",
    }),
});
