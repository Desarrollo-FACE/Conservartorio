import Joi from "joi";
import { personaBaseValidation, personaUpdateBaseValidation } from "./persona.validation.js";

const camposPropiosAlumno = Joi.object({
  fecha_ingreso: Joi.date()
    .iso()
    .allow(null, "")
    .messages({
      "date.base": "La fecha de ingreso debe tener un formato válido (YYYY-MM-DD).",
    }),

  fecha_retiro: Joi.date()
    .iso()
    .allow(null, "")
    .messages({
      "date.base": "La fecha de retiro debe tener un formato válido (YYYY-MM-DD).",
    }),

  estado: Joi.string()
    .trim()
    .valid("Matriculado", "Egresado", "Retirado", "Congelado")
    .default("Matriculado")
    .messages({
      "any.only": "El estado debe ser: Matriculado, Egresado, Retirado o Congelado.",
    }),
});

// El alumno hereda todos los campos de Persona y añade sus campos académicos
export const alumnoValidation = personaBaseValidation.concat(camposPropiosAlumno);

export const alumnoUpdateValidation = personaUpdateBaseValidation
  .concat(camposPropiosAlumno.fork(["fecha_ingreso", "fecha_retiro", "estado"], (s) => s.optional()))
  .min(1)
  .messages({
    "object.min": "Debe enviar al menos un campo para actualizar.",
  });
