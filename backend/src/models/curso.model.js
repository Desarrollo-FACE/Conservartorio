import { EntitySchema } from "typeorm";

export const Curso = new EntitySchema({
  name: "Curso",
  tableName: "cursos",
  columns: {
    id: {
      name: "id_curso",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_docente: {
      type: "int",
      nullable: true,
    },
    id_instrumento: {
      type: "int",
      nullable: true,
    },
    codigo: {
      type: "varchar",
      length: 16,
      nullable: false,
    },
    nombre: {
      type: "varchar",
      length: 64,
      nullable: false,
    },
    descripcion: {
      type: "varchar",
      length: 255,
      nullable: true,
    },
    tipo: {
      type: "varchar",
      length: 32,
      nullable: false, // "instrumento" | "teorico"
    },
    nivel: {
      type: "varchar",
      length: 32,
      nullable: false,
    },
    year: {
      type: "int",
      nullable: false,
    },
    periodo: {
      type: "int",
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
    docente: {
      target: "Docente",
      type: "many-to-one",
      joinColumn: { name: "id_docente", referencedColumnName: "id" },
      inverseSide: "cursos",
      nullable: true,
      onDelete: "SET NULL",
    },
    instrumento: {
      target: "Instrumento",
      type: "many-to-one",
      joinColumn: { name: "id_instrumento", referencedColumnName: "id" },
      inverseSide: "cursos",
      nullable: true,
      onDelete: "SET NULL",
    },
    inscripciones: {
      target: "AlumnoCurso",
      type: "one-to-many",
      inverseSide: "curso",
    },
  },
});
