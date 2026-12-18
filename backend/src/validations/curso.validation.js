import Joi from "joi";

export const cursoValidation = Joi.object({
  codigo: Joi.string()
    .trim()
    .max(16)
    .required()
    .messages({
      "string.max": "El código del curso no puede exceder los 16 caracteres.",
      "any.required": "El código del curso es obligatorio.",
    }),

  nombre: Joi.string()
    .trim()
    .max(64)
    .required()
    .messages({
      "string.max": "El nombre del curso no puede exceder los 64 caracteres.",
      "any.required": "El nombre del curso es obligatorio.",
    }),

  descripcion: Joi.string()
    .trim()
    .max(255)
    .allow(null, ""),

  tipo: Joi.string()
    .trim()
    .valid("instrumento", "teorico")
    .default("instrumento")
    .required()
    .messages({
      "any.only": "El tipo de curso debe ser 'instrumento' o 'teorico'.",
      "any.required": "El tipo de curso es obligatorio.",
    }),

  nivel: Joi.string()
    .trim()
    .max(32)
    .required()
    .messages({
      "string.empty": "El nivel del curso es obligatorio.",
      "string.max": "El nivel del curso no puede exceder los 32 caracteres.",
      "any.required": "El nivel del curso es obligatorio.",
    }),

  year: Joi.number()
    .integer()
    .min(1990)
    .max(2100)
    .required()
    .messages({
      "any.required": "El año del curso es obligatorio.",
    }),

  periodo: Joi.number()
    .integer()
    .valid(1, 2)
    .required()
    .messages({
      "any.only": "El periodo debe ser 1 o 2.",
      "any.required": "El periodo del curso es obligatorio.",
    }),

  id_docente: Joi.number()
    .integer()
    .positive()
    .allow(null, ""),

  id_instrumento: Joi.number()
    .integer()
    .positive()
    .allow(null, ""),
})
  .required()
  .messages({ "any.required": "Los datos del curso son obligatorios." });

export const cursoUpdateValidation = cursoValidation
  .fork(
    [
      "codigo",
      "nombre",
      "descripcion",
      "tipo",
      "nivel",
      "year",
      "periodo",
      "id_docente",
      "id_instrumento",
    ],
    (schema) => schema.optional(),
  )
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo para actualizar.",
  });

export const actualizarNotaValidation = Joi.object({
  nota_final: Joi.number()
    .min(1.0)
    .max(7.0)
    .precision(1)
    .allow(null)
    .messages({
      "number.min": "La nota mínima es 1.0.",
      "number.max": "La nota máxima es 7.0.",
    }),

  asistencia: Joi.number()
    .integer()
    .min(0)
    .max(100)
    .allow(null)
    .messages({
      "number.min": "La asistencia mínima es 0%.",
      "number.max": "La asistencia máxima es 100%.",
    }),

  estado: Joi.string()
    .trim()
    .valid("Cursando", "Inscrito", "Aprobado", "Reprobado", "Retirado")
    .allow(null, "")
    .messages({
      "any.only": "El estado de la inscripción debe ser: Cursando, Inscrito, Aprobado, Reprobado o Retirado.",
    }),
})
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo (nota_final, asistencia o estado) para actualizar.",
  });

