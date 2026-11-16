import { EntitySchema } from "typeorm";

export const Agrupacion = new EntitySchema({
  name: "Agrupacion",
  tableName: "agrupaciones",
  columns: {
    id: {
      name: "id_agrupacion",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_docente: {
      type: "int",
      nullable: true,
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
    activa: {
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
    docente: {
      target: "Docente",
      type: "many-to-one",
      joinColumn: { name: "id_docente", referencedColumnName: "id" },
      inverseSide: "agrupaciones",
      nullable: true,
      onDelete: "SET NULL",
    },
    matriculas: {
      target: "MatriculaAgrupacion",
      type: "one-to-many",
      inverseSide: "agrupacion",
    },
  },
});

