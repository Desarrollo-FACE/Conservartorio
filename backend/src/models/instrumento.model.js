import { EntitySchema } from "typeorm";

export const Instrumento = new EntitySchema({
  name: "Instrumento",
  tableName: "instrumentos",
  columns: {
    id: {
      name: "id_instrumento",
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
    descripcion: {
      type: "varchar",
      length: 255,
      nullable: true,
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
    cursos: {
      target: "Curso",
      type: "one-to-many",
      inverseSide: "instrumento",
    },
    prestamos: {
      target: "PrestamoAlumno",
      type: "one-to-many",
      inverseSide: "instrumento",
    },
  },
});

