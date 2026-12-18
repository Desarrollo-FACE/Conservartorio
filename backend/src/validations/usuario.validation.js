import Joi from "joi";
import { personaBaseValidation, personaUpdateBaseValidation } from "./persona.validation.js";

const especialidadCondicional = Joi.when("roles", {
  is: Joi.array().has("docente"),
  then: Joi.string()
    .trim()
    .max(64)
    .required()
    .messages({
      "string.empty": "La especialidad es obligatoria cuando el usuario tiene el rol Docente.",
      "string.max": "La especialidad debe tener como máximo 64 caracteres.",
      "any.required": "La especialidad es obligatoria cuando el usuario tiene el rol Docente.",
    }),
  otherwise: Joi.string()
    .trim()
    .max(64)
    .allow(null, "")
    .optional()
    .messages({
      "string.max": "La especialidad debe tener como máximo 64 caracteres.",
    }),
});

const camposPropiosUsuario = Joi.object({
  password: Joi.string()
    .min(6)
    .max(64)
    .allow(null, "")
    .messages({
      "string.min": "La contraseña debe tener al menos 6 caracteres.",
    }),

  activo: Joi.boolean()
    .default(true)
    .messages({
      "boolean.base": "El campo 'activo' debe ser un valor booleano (true o false).",
    }),

  crear_cuenta: Joi.boolean().optional(),

  roles: Joi.array()
    .items(Joi.string().trim().valid("admin", "docente", "alumno", "apoderado"))
    .default([])
    .messages({
      "array.base": "Los roles deben enviarse en formato de arreglo.",
    }),

  especialidad: especialidadCondicional,
});

export const usuarioValidation = personaBaseValidation.concat(camposPropiosUsuario);

export const usuarioUpdateValidation = personaUpdateBaseValidation
  .concat(
    camposPropiosUsuario.fork(["password", "activo", "roles"], (s) => s.optional()),
  )
  .min(1)
  .messages({
    "object.min": "Debe haber al menos un campo para actualizar.",
  });
