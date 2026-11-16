import Joi from "joi";
import { personaUpdateBaseValidation } from "./persona.validation.js";

const camposPropiosApoderado = Joi.object({
  id_persona: Joi.number().integer().positive().allow(null, ""),

  nombres: Joi.when("id_persona", {
    is: Joi.exist().not(null, ""),
    then: Joi.string().trim().max(64).optional(),
    otherwise: Joi.string().trim().max(64).required().messages({
      "string.max": "Los nombres deben tener como máximo 64 caracteres.",
      "any.required": "Los nombres del apoderado son obligatorios si no se especifica una persona existente.",
    }),
  }),

  id_alumno: Joi.number().integer().positive().allow(null, ""),
  parentesco: Joi.string().trim().max(32).default("Tutor"),
});

// El apoderado combina los campos biográficos de Persona con los datos de tutela
export const apoderadoValidation = personaUpdateBaseValidation.concat(camposPropiosApoderado);

export const vincularApoderadoValidation = Joi.object({
  id_apoderado: Joi.number().integer().positive().required().messages({
    "any.required": "El ID del apoderado es obligatorio.",
  }),
  id_alumno: Joi.number().integer().positive().required().messages({
    "any.required": "El ID del alumno es obligatorio.",
  }),
  parentesco: Joi.string().trim().max(32).default("Tutor"),
});
