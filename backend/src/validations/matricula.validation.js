import Joi from "joi";

export const matriculaValidation = Joi.object({
  id_alumno: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      "any.required": "El ID del alumno es obligatorio para matricular.",
    }),

  id_beneficio: Joi.number()
    .integer()
    .positive()
    .allow(null, ""),

  porcentaje: Joi.number()
    .min(0)
    .max(100)
    .default(0)
    .messages({
      "number.min": "El porcentaje no puede ser menor a 0%.",
      "number.max": "El porcentaje no puede superar el 100%.",
    }),

  monto: Joi.number()
    .integer()
    .min(0)
    .default(0)
    .messages({
      "number.min": "El monto mensual no puede ser negativo.",
    }),

  meses_totales: Joi.number()
    .integer()
    .min(1)
    .max(12)
    .default(10)
    .messages({
      "number.min": "Los meses totales deben ser al menos 1.",
      "number.max": "Los meses totales no pueden superar 12.",
    }),

  meses_pagados: Joi.number()
    .integer()
    .min(0)
    .max(12)
    .default(0)
    .messages({
      "number.min": "Los meses pagados no pueden ser negativos.",
      "number.max": "Los meses pagados no pueden superar 12.",
    }),

  year: Joi.number()
    .integer()
    .min(1990)
    .max(2100)
    .default(() => new Date().getFullYear()),

  periodo: Joi.number()
    .integer()
    .valid(1, 2)
    .default(1)
    .messages({
      "any.only": "El periodo debe ser 1 o 2.",
    }),

  id_agrupacion: Joi.number()
    .integer()
    .positive()
    .allow(null, ""),
})
  .required()
  .messages({ "any.required": "Los datos de la matrícula son obligatorios." });

export const matriculaUpdateValidation = matriculaValidation
  .fork(
    [
      "id_alumno",
      "id_beneficio",
      "porcentaje",
      "monto",
      "meses_totales",
      "meses_pagados",
      "year",
      "periodo",
      "id_agrupacion",
    ],
    (schema) => schema.optional(),
  )
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo para actualizar.",
  });

