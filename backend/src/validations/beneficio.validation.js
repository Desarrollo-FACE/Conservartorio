import Joi from "joi";

export const beneficioValidation = Joi.object({
  nombre: Joi.string()
    .trim()
    .max(64)
    .required()
    .messages({
      "string.max": "El nombre del beneficio no puede superar los 64 caracteres.",
      "any.required": "El nombre del beneficio es obligatorio.",
    }),
})
  .required()
  .messages({ "any.required": "Los datos del beneficio son obligatorios." });

export const beneficioUpdateValidation = Joi.object({
  nombre: Joi.string().trim().max(64).required(),
});

