import { EntitySchema } from "typeorm";

export const Administrador = new EntitySchema({
  name: "Administrador",
  tableName: "administradores",
  columns: {
    id: {
      name: "id_administrador",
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
      inverseSide: "administrador",
      onDelete: "CASCADE",
    },
  },
});

