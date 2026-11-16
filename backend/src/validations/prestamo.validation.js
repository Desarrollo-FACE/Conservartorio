import Joi from "joi";

export const prestamoValidation = Joi.object({
  id_alumno: Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      "any.required": "El ID del alumno es obligatorio para registrar el préstamo.",
    }),

  id_instrumento: Joi.number()
    .integer()
    .positive()
    .allow(null, ""),

  instrumento: Joi.string()
    .trim()
    .max(64)
    .allow(null, ""),

  fecha_prestamo: Joi.date()
    .iso()
    .default(() => new Date().toISOString().split("T")[0])
    .messages({
      "date.base": "La fecha de préstamo debe tener formato válido (YYYY-MM-DD).",
    }),

  fecha_devolucion: Joi.date()
    .iso()
    .allow(null, "")
    .messages({
      "date.base": "La fecha de devolución debe tener formato válido (YYYY-MM-DD).",
    }),

  estado: Joi.string()
    .trim()
    .valid("Prestado", "Devuelto", "Pendiente", "Deudor")
    .default("Prestado")
    .messages({
      "any.only": "El estado del préstamo debe ser: Prestado, Devuelto, Pendiente o Deudor.",
    }),
})
  .or("id_instrumento", "instrumento")
  .required()
  .messages({
    "object.missing": "Debe especificar el id_instrumento o el nombre del instrumento a prestar.",
    "any.required": "Los datos del préstamo son obligatorios.",
  });

export const prestamoUpdateValidation = Joi.object({
  id_alumno: Joi.number().integer().positive(),
  id_instrumento: Joi.number().integer().positive(),
  fecha_prestamo: Joi.date().iso(),
  fecha_devolucion: Joi.date().iso().allow(null, ""),
  estado: Joi.string().trim().valid("Prestado", "Devuelto", "Pendiente", "Deudor"),
})
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo para actualizar.",
  });

