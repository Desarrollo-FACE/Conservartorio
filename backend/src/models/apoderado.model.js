import { EntitySchema } from "typeorm";

export const Apoderado = new EntitySchema({
  name: "Apoderado",
  tableName: "apoderados",
  columns: {
    id: {
      name: "id_apoderado",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_persona: {
      type: "int",
      unique: true,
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
      inverseSide: "apoderado",
      onDelete: "CASCADE",
    },
    alumnos: {
      target: "ApoderadoAlumno",
      type: "one-to-many",
      inverseSide: "apoderado",
    },
  },
});

