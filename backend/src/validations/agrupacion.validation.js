import Joi from "joi";

export const agrupacionValidation = Joi.object({
  nombre: Joi.string()
    .trim()
    .max(64)
    .required()
    .messages({
      "string.max": "El nombre de la agrupación no puede superar los 64 caracteres.",
      "any.required": "El nombre de la agrupación es obligatorio.",
    }),

  descripcion: Joi.string()
    .trim()
    .max(255)
    .allow(null, ""),

  id_docente: Joi.number()
    .integer()
    .positive()
    .allow(null, ""),

  activa: Joi.boolean().default(true),
})
  .required()
  .messages({ "any.required": "Los datos de la agrupación son obligatorios." });

export const agrupacionUpdateValidation = Joi.object({
  nombre: Joi.string().trim().max(64),
  descripcion: Joi.string().trim().max(255).allow(null, ""),
  id_docente: Joi.number().integer().positive().allow(null, ""),
  activa: Joi.boolean(),
})
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo para actualizar.",
  });

