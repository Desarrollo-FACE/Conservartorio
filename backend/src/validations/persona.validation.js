import Joi from "joi";
import { validateRut } from "./rut.helper.js";

// Esquema base con todas las reglas de validación de los atributos de Persona
export const personaBaseValidation = Joi.object({
  rut: Joi.string()
    .trim()
    .max(12)
    .allow(null, "")
    .custom(validateRut, "RUT validation")
    .messages({
      "string.max": "El RUT debe tener como máximo 12 caracteres.",
    }),

  nombres: Joi.string()
    .trim()
    .max(64)
    .required()
    .messages({
      "string.max": "Los nombres deben tener como máximo 64 caracteres.",
      "any.required": "Los nombres son obligatorios.",
    }),

  apellido_paterno: Joi.string()
    .trim()
    .max(64)
    .allow(null, "")
    .messages({
      "string.max": "El apellido paterno debe tener como máximo 64 caracteres.",
    }),

  apellido_materno: Joi.string()
    .trim()
    .max(64)
    .allow(null, "")
    .messages({
      "string.max": "El apellido materno debe tener como máximo 64 caracteres.",
    }),

  email: Joi.string()
    .trim()
    .email({ tlds: { allow: false } })
    .max(64)
    .allow(null, "")
    .messages({
      "string.email": "El email debe tener un formato válido.",
      "string.max": "El email debe tener como máximo 64 caracteres.",
    }),

  telefono: Joi.string()
    .trim()
    .replace(/[\s\-\(\)\.]/g, "")
    .max(12)
    .allow(null, "")
    .messages({
      "string.max": "El teléfono debe tener como máximo 12 caracteres (sin espacios).",
    }),

  direccion: Joi.string()
    .trim()
    .max(255)
    .allow(null, "")
    .messages({
      "string.max": "La dirección debe tener como máximo 255 caracteres.",
    }),

  fecha_nacimiento: Joi.date()
    .iso()
    .allow(null, "")
    .messages({
      "date.base": "La fecha de nacimiento debe tener un formato válido (YYYY-MM-DD).",
    }),

  nacionalidad: Joi.string()
    .trim()
    .max(64)
    .allow(null, "")
    .messages({
      "string.max": "La nacionalidad debe tener como máximo 64 caracteres.",
    }),
});

export const personaUpdateBaseValidation = personaBaseValidation.fork(
  [
    "rut",
    "nombres",
    "apellido_paterno",
    "apellido_materno",
    "email",
    "telefono",
    "direccion",
    "fecha_nacimiento",
    "nacionalidad",
  ],
  (schema) => schema.optional(),
);

