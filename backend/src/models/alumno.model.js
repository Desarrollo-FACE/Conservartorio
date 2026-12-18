import { EntitySchema } from "typeorm";

export const Alumno = new EntitySchema({
  name: "Alumno",
  tableName: "alumnos",
  columns: {
    id: {
      name: "id_alumno",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_persona: {
      type: "int",
      unique: true,
      nullable: false,
    },
    fecha_ingreso: {
      type: "date",
      nullable: true,
    },
    fecha_retiro: {
      type: "date",
      nullable: true,
    },
    // Estado del alumno: "Matriculado", "Egresado", "Retirado", "Congelado"
    estado: {
      type: "varchar",
      length: 32,
      nullable: false,
    },
    created_at: {
      type: "timestamp",
      createDate: true,
    },
    updated_at: {
      type: "timestamp",
      updateDate: true,
    },
  },
  relations: {
    persona: {
      target: "Persona",
      type: "one-to-one",
      joinColumn: { name: "id_persona", referencedColumnName: "id" },
      inverseSide: "alumno",
      onDelete: "CASCADE",
    },
    inscripciones: {
      target: "AlumnoCurso",
      type: "one-to-many",
      inverseSide: "alumno",
    },
    matriculas: {
      target: "MatriculaAlumno",
      type: "one-to-many",
      inverseSide: "alumno",
    },
    prestamos: {
      target: "PrestamoAlumno",
      type: "one-to-many",
      inverseSide: "alumno",
    },
    apoderados: {
      target: "ApoderadoAlumno",
      type: "one-to-many",
      inverseSide: "alumno",
    },
  },
});

