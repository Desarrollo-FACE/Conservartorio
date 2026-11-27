import { EntitySchema } from "typeorm";

export const Docente = new EntitySchema({
  name: "Docente",
  tableName: "docentes",
  columns: {
    id: {
      name: "id_docente",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_persona: {
      type: "int",
      unique: true,
      nullable: false,
    },
    especialidad: {
      type: "varchar",
      length: 64,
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
      inverseSide: "docente",
      onDelete: "CASCADE",
    },
    cursos: {
      target: "Curso",
      type: "one-to-many",
      inverseSide: "docente",
    },
    agrupaciones: {
      target: "Agrupacion",
      type: "one-to-many",
      inverseSide: "docente",
    },
  },
});

