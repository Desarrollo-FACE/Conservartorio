import { EntitySchema } from "typeorm";

export const Usuario = new EntitySchema({
  name: "Usuario",
  tableName: "usuarios",
  columns: {
    id: {
      name: "id_usuario",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_persona: {
      type: "int",
      unique: true,
      nullable: false,
    },
    password: {
      type: "varchar",
      length: 255,
      nullable: false,
    },
    activo: {
      type: "boolean",
      nullable: false,
      default: true,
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
      inverseSide: "usuario",
      onDelete: "CASCADE",
    },
  },
});
