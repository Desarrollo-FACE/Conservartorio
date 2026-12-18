import { EntitySchema } from "typeorm";

export const Persona = new EntitySchema({
  name: "Persona",
  tableName: "personas",
  columns: {
    id: {
      name: "id_persona",
      primary: true,
      type: "int",
      generated: "increment",
    },
    rut: {
      type: "varchar",
      length: 12,
      unique: true,
      nullable: false,
    },
    nombres: {
      type: "varchar",
      length: 64,
      nullable: false,
    },
    apellido_paterno: {
      type: "varchar",
      length: 64,
      nullable: false,
    },
    apellido_materno: {
      type: "varchar",
      length: 64,
      nullable: false,
    },
    email: {
      type: "varchar",
      length: 64,
      nullable: false,
    },
    telefono: {
      type: "varchar",
      length: 12,
      nullable: true,
    },
    direccion: {
      type: "varchar",
      length: 255,
      nullable: true,
    },
    fecha_nacimiento: {
      type: "date",
      nullable: true,
    },
    nacionalidad: {
      type: "varchar",
      length: 64,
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
    usuario: {
      target: "Usuario",
      type: "one-to-one",
      inverseSide: "persona",
    },
    administrador: {
      target: "Administrador",
      type: "one-to-one",
      inverseSide: "persona",
    },
    docente: {
      target: "Docente",
      type: "one-to-one",
      inverseSide: "persona",
    },
    alumno: {
      target: "Alumno",
      type: "one-to-one",
      inverseSide: "persona",
    },
    apoderado: {
      target: "Apoderado",
      type: "one-to-one",
      inverseSide: "persona",
    },
  },
});

