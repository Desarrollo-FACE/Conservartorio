import Joi from "joi";

export const instrumentoValidation = Joi.object({
  nombre: Joi.string()
    .trim()
    .max(64)
    .required()
    .messages({
      "string.max": "El nombre del instrumento no puede superar los 64 caracteres.",
      "any.required": "El nombre del instrumento es obligatorio.",
    }),

  descripcion: Joi.string()
    .trim()
    .max(255)
    .allow(null, ""),
})
  .required()
  .messages({ "any.required": "Los datos del instrumento son obligatorios." });

export const instrumentoUpdateValidation = Joi.object({
  nombre: Joi.string().trim().max(64),
  descripcion: Joi.string().trim().max(255).allow(null, ""),
})
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo para actualizar.",
  });

