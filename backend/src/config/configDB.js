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
  DATABASE_URL,
  DB_HOST,
  DB_PORT,
  DB_NAME,
  DB_USER,
  DB_PASSWORD,
  DB_SSL,
  DB_SYNC,
} from "./configEnv.js";

const esHostSupabase =
  Boolean(DATABASE_URL && DATABASE_URL.includes("supabase.")) ||
  Boolean(DB_HOST && DB_HOST.includes("supabase."));

const usarSSL =
  DB_SSL === "true" ||
  (DB_SSL !== "false" && esHostSupabase);

const sincronizarEsquema = DB_SYNC !== "false";

const connectionOptions = DATABASE_URL
  ? { url: DATABASE_URL }
  : {
      host: DB_HOST,
      port: Number(DB_PORT) || 5432,
      database: DB_NAME,
      username: DB_USER,
      password: DB_PASSWORD,
    };

export const AppDataSource = new DataSource({
  type: "postgres",
  ...connectionOptions,
  ssl: usarSSL ? { rejectUnauthorized: false } : false,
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
  synchronize: sincronizarEsquema,
  logging: false,
});

export async function connectDB(maxIntentos = 10, esperaMs = 2000) {
  for (let intento = 1; intento <= maxIntentos; intento++) {
    try {
      await AppDataSource.initialize();
      console.log("=> Conexión exitosa a la base de datos PostgreSQL!");
      return;
    } catch (error) {
      if (intento === maxIntentos) {
        console.error("Error al conectar con la base de datos:", error);
        process.exit(1);
      }
      console.warn(
        `Base de datos no disponible aún (intento ${intento}/${maxIntentos}). Reintentando en ${esperaMs / 1000}s...`,
      );
      await new Promise((resolve) => setTimeout(resolve, esperaMs));
    }
  }
}
