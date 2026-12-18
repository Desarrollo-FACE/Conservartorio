import Joi from "joi";
import { personaBaseValidation, personaUpdateBaseValidation } from "./persona.validation.js";

const camposPropiosDocente = Joi.object({
  especialidad: Joi.string()
    .trim()
    .max(64)
    .required()
    .messages({
      "string.empty": "La especialidad del docente es obligatoria.",
      "string.max": "La especialidad debe tener como máximo 64 caracteres.",
      "any.required": "La especialidad del docente es obligatoria.",
    }),
  password: Joi.string()
    .min(6)
    .max(64)
    .allow(null, "")
    .messages({
      "string.min": "La contraseña debe tener al menos 6 caracteres.",
    }),
});

export const docenteValidation = personaBaseValidation.concat(camposPropiosDocente);

export const docenteUpdateValidation = personaUpdateBaseValidation
  .concat(camposPropiosDocente.fork(["especialidad", "password"], (s) => s.optional()))
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo para actualizar.",
  });
