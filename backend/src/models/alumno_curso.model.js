import { EntitySchema } from "typeorm";

export const AlumnoCurso = new EntitySchema({
  name: "AlumnoCurso",
  tableName: "alumnos_cursos",
  columns: {
    id_curso: {
      primary: true,
      type: "int",
    },
    id_alumno: {
      primary: true,
      type: "int",
    },
    // Define si el alumno esta "Aprobado", "Reprobado", "Cursando", etc.
    estado: {
      type: "varchar",
      length: 32,
      nullable: true,
    },
    nota_final: {
      type: "decimal",
      precision: 3,
      scale: 1,
      nullable: true,
    },
    asistencia: {
      type: "int",
      nullable: true,
      default: 0,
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
    alumno: {
      target: "Alumno",
      type: "many-to-one",
      joinColumn: { name: "id_alumno", referencedColumnName: "id" },
      inverseSide: "inscripciones",
      onDelete: "RESTRICT",
    },
    curso: {
      target: "Curso",
      type: "many-to-one",
      joinColumn: { name: "id_curso", referencedColumnName: "id" },
      inverseSide: "inscripciones",
      onDelete: "RESTRICT",
    },
  },
});
