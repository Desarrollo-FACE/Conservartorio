import { EntitySchema } from "typeorm";

export const MatriculaAlumno = new EntitySchema({
  name: "MatriculaAlumno",
  tableName: "matriculas_alumnos",
  columns: {
    id: {
      name: "id_matricula",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_alumno: {
      type: "int",
      nullable: false,
    },
    id_beneficio: {
      type: "int",
      nullable: true,
    },
    porcentaje: {
      type: "decimal",
      precision: 5,
      scale: 2,
      nullable: false,
      default: 0,
    },
    monto: {
      type: "int",
      nullable: false,
      default: 0,
    },
    meses_totales: {
      type: "int",
      nullable: false,
      default: 10,
    },
    meses_pagados: {
      type: "int",
      nullable: false,
      default: 0,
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
  uniques: [
    {
      name: "UQ_matricula_alumno_periodo",
      columns: ["id_alumno", "year", "periodo"],
    },
  ],
  relations: {
    alumno: {
      target: "Alumno",
      type: "many-to-one",
      joinColumn: { name: "id_alumno", referencedColumnName: "id" },
      inverseSide: "matriculas",
      onDelete: "RESTRICT",
    },
    beneficio: {
      target: "Beneficio",
      type: "many-to-one",
      joinColumn: { name: "id_beneficio", referencedColumnName: "id" },
      inverseSide: "matriculas",
      nullable: true,
      onDelete: "SET NULL",
    },
    agrupaciones: {
      target: "MatriculaAgrupacion",
      type: "one-to-many",
      inverseSide: "matricula",
    },
  },
});
