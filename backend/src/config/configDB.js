"use strict";
import { DataSource } from "typeorm";
import { Persona } from "../models/persona.model.js";
import { Usuario } from "../models/usuario.model.js";
import { Administrador } from "../models/administrador.model.js";
import { Docente } from "../models/docente.model.js";
import { Alumno } from "../models/alumno.model.js";
import { Apoderado } from "../models/apoderado.model.js";
import { ApoderadoAlumno } from "../models/apoderado_alumno.model.js";
import { Instrumento } from "../models/instrumento.model.js";
import { Beneficio } from "../models/beneficio.model.js";
import { Curso } from "../models/curso.model.js";
import { AlumnoCurso } from "../models/alumno_curso.model.js";
import { PrestamoAlumno } from "../models/prestamo_alumno.model.js";
import { MatriculaAlumno } from "../models/matricula_alumno.model.js";
import { Agrupacion } from "../models/agrupacion.model.js";
import { MatriculaAgrupacion } from "../models/matricula_agrupacion.model.js";
import {
  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
} from "./configEnv.js";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: DB_HOST,
  port: Number(DB_PORT) || 5432,
  database: DB_NAME,
  username: DB_USER,
  password: DB_PASSWORD,
  entities: [
    Persona,
    Usuario,
    Administrador,
    Docente,
    Alumno,
    Apoderado,
    ApoderadoAlumno,
    Instrumento,
    Beneficio,
    Curso,
    AlumnoCurso,
    PrestamoAlumno,
    MatriculaAlumno,
    Agrupacion,
    MatriculaAgrupacion,
  ],
  synchronize: true,
  logging: false,
});

export async function connectDB() {
  try {
    await AppDataSource.initialize();
    console.log("=> Conexión exitosa a la base de datos PostgreSQL!");
  } catch (error) {
    console.error("Error al conectar con la base de datos:", error);
    process.exit(1);
  }
}
