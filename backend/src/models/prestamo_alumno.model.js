import { EntitySchema } from "typeorm";

export const PrestamoAlumno = new EntitySchema({
  name: "PrestamoAlumno",
  tableName: "prestamos_alumnos",
  columns: {
    id: {
      name: "id_prestamo",
      primary: true,
      type: "int",
      generated: "increment",
    },
    id_alumno: {
      type: "int",
      nullable: false,
    },
    id_instrumento: {
      type: "int",
      nullable: false,
    },
    fecha_prestamo: {
      type: "date",
      nullable: false,
      default: () => "CURRENT_DATE",
    },
    fecha_devolucion: {
      type: "date",
      nullable: true,
    },
    // Estado del prestamo: "Prestado", "Devuelto", "Pendiente", "Deudor"
    estado: {
      type: "varchar",
      length: 32,
      nullable: false,
      default: "Prestado",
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
    alumno: {
      target: "Alumno",
      type: "many-to-one",
      joinColumn: { name: "id_alumno", referencedColumnName: "id" },
      inverseSide: "prestamos",
      onDelete: "RESTRICT",
    },
    instrumento: {
      target: "Instrumento",
      type: "many-to-one",
      joinColumn: { name: "id_instrumento", referencedColumnName: "id" },
      inverseSide: "prestamos",
      onDelete: "RESTRICT",
    },
  },
});
