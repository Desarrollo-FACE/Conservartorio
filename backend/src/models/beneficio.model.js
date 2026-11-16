import { EntitySchema } from "typeorm";

export const Beneficio = new EntitySchema({
  name: "Beneficio",
  tableName: "beneficios",
  columns: {
    id: {
      name: "id_beneficio",
      primary: true,
      type: "int",
      generated: "increment",
    },
    nombre: {
      type: "varchar",
      length: 64,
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
    matriculas: {
      target: "MatriculaAlumno",
      type: "one-to-many",
      inverseSide: "beneficio",
    },
  },
});

