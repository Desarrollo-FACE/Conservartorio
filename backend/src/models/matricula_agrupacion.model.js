import { EntitySchema } from "typeorm";

export const MatriculaAgrupacion = new EntitySchema({
  name: "MatriculaAgrupacion",
  tableName: "matriculas_agrupaciones",
  columns: {
    id_matricula: {
      primary: true,
      type: "int",
    },
    id_agrupacion: {
      primary: true,
      type: "int",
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
    matricula: {
      target: "MatriculaAlumno",
      type: "many-to-one",
      joinColumn: { name: "id_matricula", referencedColumnName: "id" },
      inverseSide: "agrupaciones",
      onDelete: "RESTRICT",
    },
    agrupacion: {
      target: "Agrupacion",
      type: "many-to-one",
      joinColumn: { name: "id_agrupacion", referencedColumnName: "id" },
      inverseSide: "matriculas",
      onDelete: "RESTRICT",
    },
  },
});

