import { EntitySchema } from "typeorm";

export const ApoderadoAlumno = new EntitySchema({
  name: "ApoderadoAlumno",
  tableName: "apoderados_alumnos",
  columns: {
    id_apoderado: {
      primary: true,
      type: "int",
    },
    id_alumno: {
      primary: true,
      type: "int",
    },
    parentesco: {
      type: "varchar",
      length: 32,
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
    apoderado: {
      target: "Apoderado",
      type: "many-to-one",
      joinColumn: { name: "id_apoderado", referencedColumnName: "id" },
      inverseSide: "alumnos",
      onDelete: "RESTRICT",
    },
    alumno: {
      target: "Alumno",
      type: "many-to-one",
      joinColumn: { name: "id_alumno", referencedColumnName: "id" },
      inverseSide: "apoderados",
      onDelete: "RESTRICT",
    },
  },
});

