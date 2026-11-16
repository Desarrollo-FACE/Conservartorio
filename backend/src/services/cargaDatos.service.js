import * as XLSX from "xlsx";
import { AppDataSource } from "../config/configDB.js";
import { Persona } from "../models/persona.model.js";
import { Alumno } from "../models/alumno.model.js";
import { MatriculaAlumno } from "../models/matricula_alumno.model.js";
import { Beneficio } from "../models/beneficio.model.js";
import { Agrupacion } from "../models/agrupacion.model.js";
import { MatriculaAgrupacion } from "../models/matricula_agrupacion.model.js";
import { Curso } from "../models/curso.model.js";
import { AlumnoCurso } from "../models/alumno_curso.model.js";
import { Docente } from "../models/docente.model.js";
import { Instrumento } from "../models/instrumento.model.js";
import { PrestamoAlumno } from "../models/prestamo_alumno.model.js";
import { Apoderado } from "../models/apoderado.model.js";
import { ApoderadoAlumno } from "../models/apoderado_alumno.model.js";
import { normalizarTelefono } from "./persona.service.js";
import { normalizarRut } from "../validations/rut.helper.js";

const personaRepo = AppDataSource.getRepository(Persona);
const alumnoRepo = AppDataSource.getRepository(Alumno);
const matriculaRepo = AppDataSource.getRepository(MatriculaAlumno);
const beneficioRepo = AppDataSource.getRepository(Beneficio);
const agrupacionRepo = AppDataSource.getRepository(Agrupacion);
const matriculaAgrupacionRepo = AppDataSource.getRepository(MatriculaAgrupacion);
const cursoRepo = AppDataSource.getRepository(Curso);
const inscripcionRepo = AppDataSource.getRepository(AlumnoCurso);
const docenteRepo = AppDataSource.getRepository(Docente);
const instrumentoRepo = AppDataSource.getRepository(Instrumento);
const prestamoRepo = AppDataSource.getRepository(PrestamoAlumno);
const apoderadoRepo = AppDataSource.getRepository(Apoderado);
const apoderadoAlumnoRepo = AppDataSource.getRepository(ApoderadoAlumno);

function cleanString(val) {
  if (val === undefined || val === null) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

function parseExcelDate(val) {
  if (!val) return null;
  if (typeof val === "number") {
    // 25569 es el desplazamiento en días entre el epoch de Excel (1899-12-30) y Unix (1970-01-01)
    const date = new Date(Math.round((val - 25569) * 86400 * 1000));
    if (!isNaN(date.getTime())) {
      const y = date.getUTCFullYear();
      const m = String(date.getUTCMonth() + 1).padStart(2, "0");
      const d = String(date.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }
  if (typeof val === "string") {
    const s = val.trim();
    if (!s) return null;
    const ddmmyyyy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (ddmmyyyy) {
      const dia = ddmmyyyy[1].padStart(2, "0");
      const mes = ddmmyyyy[2].padStart(2, "0");
      const anio = ddmmyyyy[3];
      return `${anio}-${mes}-${dia}`;
    }
    const yyyymmdd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    if (yyyymmdd) {
      const anio = yyyymmdd[1];
      const mes = yyyymmdd[2].padStart(2, "0");
      const dia = yyyymmdd[3].padStart(2, "0");
      return `${anio}-${mes}-${dia}`;
    }
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split("T")[0];
    }
  }
  return null;
}

function normalizarEstado(estado) {
  if (!estado) return "Matriculado";
  const e = String(estado).trim().toLowerCase();
  if (e.includes("egres")) return "Egresado";
  if (e.includes("retir")) return "Retirado";
  if (e.includes("cong")) return "Congelado";
  return "Matriculado";
}

function parsePeriodoEstudios(val) {
  let year = new Date().getFullYear();
  let periodo = 1;
  if (!val) return { year, periodo };

  const s = String(val).trim();
  const match = s.match(/(\d{4})\s*[\-\/]?\s*(\d)?/);
  if (match) {
    year = parseInt(match[1], 10);
    if (match[2]) {
      const p = parseInt(match[2], 10);
      periodo = p === 2 ? 2 : 1;
    }
  } else {
    const n = parseInt(s, 10);
    if (!isNaN(n) && n >= 1990 && n <= 2100) year = n;
  }
  return { year, periodo };
}

function parsePorcentaje(val) {
  if (val === undefined || val === null) return 0;
  if (typeof val === "number") {
    if (val > 0 && val <= 1) return Math.round(val * 100);
    return Math.round(val);
  }
  const s = String(val).replace("%", "").trim();
  const num = parseFloat(s);
  if (isNaN(num)) return 0;
  if (num > 0 && num <= 1) return Math.round(num * 100);
  return Math.round(num);
}

function parseMonto(val) {
  if (!val) return 0;
  if (typeof val === "number") return Math.round(val);
  const s = String(val).replace(/[\$\.\s]/g, "").replace(",", ".");
  const num = parseFloat(s);
  return isNaN(num) ? 0 : Math.round(num);
}

function separarNombreCompleto(nombreCompleto, apellidoRespaldo = "Conservatorio") {
  const partes = nombreCompleto.trim().split(/\s+/);
  if (partes.length === 1) {
    return { nombres: partes[0], apellido_paterno: apellidoRespaldo, apellido_materno: null };
  }
  if (partes.length === 2) {
    return { nombres: partes[0], apellido_paterno: partes[1], apellido_materno: null };
  }
  return {
    nombres: partes.slice(0, partes.length - 2).join(" "),
    apellido_paterno: partes[partes.length - 2],
    apellido_materno: partes[partes.length - 1],
  };
}

function generarCodigoCurso(nombre, tipo, nivel, year, periodo, index = 1) {
  const prefix = tipo === "instrumento" ? "INS" : "TEO";
  const slug = (nombre || "CUR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, 4);
  const nivSlug = nivel
    ? nivel
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9]/g, "")
        .toUpperCase()
        .slice(0, 2)
    : "";
  const yShort = year % 100;
  let base = nivSlug
    ? `${prefix}-${slug}-${nivSlug}-${yShort}${periodo}`
    : `${prefix}-${slug}-${yShort}${periodo}`;
  if (index > 1) {
    base = `${base.slice(0, 13)}-${index}`;
  }
  return base.slice(0, 16);
}

async function findOrCreateInstrumento(nombre) {
  const n = cleanString(nombre);
  if (!n) return null;
  const existente = await instrumentoRepo
    .createQueryBuilder("inst")
    .where("LOWER(inst.nombre) = LOWER(:n)", { n })
    .getOne();
  if (existente) return existente;

  const nuevo = instrumentoRepo.create({
    nombre: n,
    descripcion: `Instrumento ${n}`,
  });
  return await instrumentoRepo.save(nuevo);
}

async function findOrCreateBeneficio(nombre) {
  const n = cleanString(nombre);
  if (!n) return null;
  const existente = await beneficioRepo
    .createQueryBuilder("ben")
    .where("LOWER(ben.nombre) = LOWER(:n)", { n })
    .getOne();
  if (existente) return existente;

  const nuevo = beneficioRepo.create({ nombre: n });
  return await beneficioRepo.save(nuevo);
}

async function findOrCreateAgrupacion(nombre) {
  const n = cleanString(nombre);
  if (!n) return null;
  const existente = await agrupacionRepo
    .createQueryBuilder("agr")
    .where("LOWER(agr.nombre) = LOWER(:n)", { n })
    .getOne();
  if (existente) return existente;

  const nuevo = agrupacionRepo.create({
    nombre: n,
    descripcion: `Agrupación ${n}`,
    activa: true,
  });
  return await agrupacionRepo.save(nuevo);
}

async function findOrCreateDocente(nombreCompleto, especialidadSugerida, cacheDocentes) {
  const n = cleanString(nombreCompleto);
  if (!n) return null;

  const search = n.toLowerCase();
  const encontrado = cacheDocentes.find((d) => {
    if (!d.persona) return false;
    const pNom = `${d.persona.nombres || ""} ${d.persona.apellido_paterno || ""} ${d.persona.apellido_materno || ""}`
      .trim()
      .toLowerCase();
    const pCorto = `${d.persona.nombres || ""} ${d.persona.apellido_paterno || ""}`
      .trim()
      .toLowerCase();
    const invNom = `${d.persona.apellido_paterno || ""} ${d.persona.nombres || ""}`
      .trim()
      .toLowerCase();
    return (
      pNom === search ||
      pCorto === search ||
      invNom === search ||
      pNom.includes(search) ||
      search.includes(pCorto)
    );
  });

  if (encontrado) {
    if (!encontrado.especialidad && especialidadSugerida) {
      encontrado.especialidad = especialidadSugerida.slice(0, 64);
      await docenteRepo.save(encontrado);
    }
    return encontrado;
  }

  const { nombres, apellido_paterno, apellido_materno } = separarNombreCompleto(n, "Docente");

  const nuevaPersona = personaRepo.create({
    nombres: nombres.slice(0, 64),
    apellido_paterno: apellido_paterno ? apellido_paterno.slice(0, 64) : null,
    apellido_materno: apellido_materno ? apellido_materno.slice(0, 64) : null,
    email: null,
    telefono: null,
  });
  const personaGuardada = await personaRepo.save(nuevaPersona);

  const nuevoDocente = docenteRepo.create({
    id_persona: personaGuardada.id,
    especialidad: (especialidadSugerida || "Música").slice(0, 64),
  });
  const docenteGuardado = await docenteRepo.save(nuevoDocente);
  docenteGuardado.persona = personaGuardada;
  cacheDocentes.push(docenteGuardado);

  return docenteGuardado;
}

async function findOrCreateCurso(datosCurso) {
  const { nombre, tipo, year, periodo, id_docente, id_instrumento, nivel } = datosCurso;
  const nivelLimpio = cleanString(nivel);

  // El nivel es propio del curso: la búsqueda distingue por nombre, tipo, año, periodo y nivel
  const qb = cursoRepo
    .createQueryBuilder("c")
    .where("LOWER(c.nombre) = LOWER(:nombre)", { nombre })
    .andWhere("c.tipo = :tipo", { tipo })
    .andWhere("c.year = :year", { year })
    .andWhere("c.periodo = :periodo", { periodo });

  if (nivelLimpio) {
    qb.andWhere("LOWER(c.nivel) = LOWER(:nivel)", { nivel: nivelLimpio });
  } else {
    qb.andWhere("(c.nivel IS NULL OR c.nivel = '')");
  }

  const candidatos = await qb.getMany();

  // Si hay varios profesores dictando el mismo nivel, se asocia al curso del profesor correspondiente
  let cursoExistente = null;
  if (id_docente) {
    cursoExistente =
      candidatos.find((c) => c.id_docente === id_docente) ||
      candidatos.find((c) => !c.id_docente) ||
      null;
  } else {
    cursoExistente = candidatos[0] || null;
  }

  if (cursoExistente) {
    let actualizado = false;
    if (id_docente && !cursoExistente.id_docente) {
      cursoExistente.id_docente = id_docente;
      actualizado = true;
    }
    if (id_instrumento && !cursoExistente.id_instrumento) {
      cursoExistente.id_instrumento = id_instrumento;
      actualizado = true;
    }
    if (nivelLimpio && !cursoExistente.nivel) {
      cursoExistente.nivel = nivelLimpio;
      actualizado = true;
    }
    if (actualizado) await cursoRepo.save(cursoExistente);
    return { curso: cursoExistente, nuevo: false };
  }

  let codigo = generarCodigoCurso(nombre, tipo, nivelLimpio, year, periodo, 1);
  let existeCod = await cursoRepo.findOne({ where: { codigo } });
  let idx = 2;
  while (existeCod) {
    codigo = generarCodigoCurso(nombre, tipo, nivelLimpio, year, periodo, idx);
    existeCod = await cursoRepo.findOne({ where: { codigo } });
    idx++;
  }

  const descNivel = nivelLimpio ? ` - ${nivelLimpio}` : "";
  const nuevoCurso = cursoRepo.create({
    codigo,
    nombre: nombre.slice(0, 64),
    tipo,
    year,
    periodo,
    nivel: nivelLimpio ? nivelLimpio.slice(0, 32) : null,
    id_docente: id_docente || null,
    id_instrumento: id_instrumento || null,
    descripcion: `Curso de ${nombre}${descNivel} (${year}-${periodo})`.slice(0, 255),
  });

  const cursoGuardado = await cursoRepo.save(nuevoCurso);
  return { curso: cursoGuardado, nuevo: true };
}

async function vincularApoderadoIndividual({
  nombreCompleto,
  telefono,
  email,
  direccion,
  parentesco,
  alumno,
  apellidoAlumno,
}) {
  const telLimpio = normalizarTelefono(telefono);
  const emailLimpio = cleanString(email)?.toLowerCase() || null;
  const nomLimpio = cleanString(nombreCompleto);

  if (!nomLimpio && !telLimpio && !emailLimpio) return false;

  const { nombres, apellido_paterno, apellido_materno } = nomLimpio
    ? separarNombreCompleto(nomLimpio, apellidoAlumno || "Tutor")
    : {
        nombres: `${parentesco} de ${alumno.persona?.nombres || "Alumno"}`.slice(0, 64),
        apellido_paterno: apellidoAlumno || "Tutor",
        apellido_materno: null,
      };

  let personaApod = null;
  if (emailLimpio) {
    personaApod = await personaRepo.findOne({ where: { email: emailLimpio } });
  }
  if (!personaApod && nomLimpio) {
    personaApod = await personaRepo
      .createQueryBuilder("p")
      .where("LOWER(p.nombres) = LOWER(:nom) AND LOWER(p.apellido_paterno) = LOWER(:ap)", {
        nom: nombres,
        ap: apellido_paterno,
      })
      .getOne();
  }
  if (!personaApod && !nomLimpio && telLimpio) {
    personaApod = await personaRepo.findOne({ where: { telefono: telLimpio } });
  }

  if (!personaApod) {
    personaApod = await personaRepo.save(
      personaRepo.create({
        nombres: nombres.slice(0, 64),
        apellido_paterno: apellido_paterno ? apellido_paterno.slice(0, 64) : null,
        apellido_materno: apellido_materno ? apellido_materno.slice(0, 64) : null,
        telefono: telLimpio,
        email: emailLimpio,
        direccion: direccion || null,
      }),
    );
  } else {
    let cambios = false;
    if (telLimpio && !personaApod.telefono) {
      personaApod.telefono = telLimpio;
      cambios = true;
    }
    if (emailLimpio && !personaApod.email) {
      personaApod.email = emailLimpio;
      cambios = true;
    }
    if (direccion && !personaApod.direccion) {
      personaApod.direccion = direccion;
      cambios = true;
    }
    if (cambios) await personaRepo.save(personaApod);
  }

  let apoderado = await apoderadoRepo.findOne({ where: { id_persona: personaApod.id } });
  if (!apoderado) {
    apoderado = await apoderadoRepo.save(apoderadoRepo.create({ id_persona: personaApod.id }));
  }

  const existeVinculo = await apoderadoAlumnoRepo.findOne({
    where: { id_apoderado: apoderado.id, id_alumno: alumno.id },
  });
  if (!existeVinculo) {
    await apoderadoAlumnoRepo.save(
      apoderadoAlumnoRepo.create({
        id_apoderado: apoderado.id,
        id_alumno: alumno.id,
        parentesco,
      }),
    );
    return true;
  }
  if (existeVinculo.parentesco === "Tutor" && parentesco !== "Tutor") {
    existeVinculo.parentesco = parentesco;
    await apoderadoAlumnoRepo.save(existeVinculo);
  }
  return false;
}

export async function procesarCargaDatos(buffer) {
  if (!buffer || buffer.length === 0) {
    throw new Error("El archivo Excel está vacío o no se recibió correctamente.");
  }

  const wb = XLSX.read(buffer, { type: "buffer" });
  if (!wb.SheetNames || wb.SheetNames.length === 0) {
    throw new Error("El libro de Excel no contiene hojas de trabajo.");
  }

  let sheetName = wb.SheetNames.find(
    (s) =>
      s.toLowerCase().includes("base datos alumnos") ||
      s.toLowerCase().includes("alumnos"),
  );
  if (!sheetName) sheetName = wb.SheetNames[0];

  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, blankrows: false });

  if (rows.length < 2) {
    throw new Error("La hoja de cálculo no contiene suficientes filas de datos.");
  }

  let headerIndex = -1;
  let headers = [];

  for (let r = 0; r < Math.min(rows.length, 6); r++) {
    const fila = rows[r];
    if (Array.isArray(fila)) {
      const matchKeywords = fila.some((c) => {
        const text = String(c || "").toUpperCase();
        return (
          text.includes("ESTADO DEL ALUMNO") ||
          text.includes("NOMBRES") ||
          text.includes("CEDULA")
        );
      });
      if (matchKeywords) {
        headerIndex = r;
        headers = fila.map((c) => cleanString(c) || "");
        break;
      }
    }
  }

  if (headerIndex === -1) {
    throw new Error("No se pudo identificar la fila de encabezados en el archivo Excel.");
  }

  const mapaCols = {};
  let profesorCount = 0;

  headers.forEach((h, idx) => {
    const upper = h.toUpperCase();
    if (upper.includes("ESTADO DEL ALUMNO")) mapaCols.estado = idx;
    else if (upper.includes("FECHA DE INGRESO")) mapaCols.fechaIngreso = idx;
    else if (upper.includes("FECHA DE EGRESO") || upper.includes("RETIRO")) mapaCols.fechaRetiro = idx;
    else if (upper.includes("INSTRUMENTO EN PRESTAMO")) mapaCols.instrumentoPrestamo = idx;
    else if (upper.includes("PERIODO DE ESTUDIOS")) mapaCols.periodoEstudios = idx;
    else if (upper === "NOMBRES") mapaCols.nombres = idx;
    else if (upper.includes("APELLIDO PATERNO")) mapaCols.apellidoPaterno = idx;
    else if (upper.includes("APELLIDO MATERNO")) mapaCols.apellidoMaterno = idx;
    else if (upper.includes("CEDULA") || upper.includes("RUT")) mapaCols.rut = idx;
    else if (upper.includes("FECHA DE NACIMIENTO")) mapaCols.fechaNacimiento = idx;
    else if (upper.includes("EDAD")) mapaCols.edad = idx;
    else if (upper.includes("NACIONALIDAD")) mapaCols.nacionalidad = idx;
    else if (upper.includes("TIPO DE BENEFICIO") || upper.includes("BENEFICIO")) mapaCols.beneficio = idx;
    else if (upper === "%" || upper.includes("PORCENTAJE")) mapaCols.porcentaje = idx;
    else if (upper.includes("MONTO MENSUAL") || upper.includes("ARANCEL")) mapaCols.montoMensual = idx;
    else if (upper.includes("MOVIL") && !upper.includes("PADRE") && !upper.includes("MADRE")) mapaCols.movil = idx;
    else if (upper.includes("E-MAIL") && !upper.includes("PADRE") && !upper.includes("MADRE")) mapaCols.email = idx;
    else if (upper.includes("AGRUPACION")) mapaCols.agrupacion = idx;
    else if (upper.includes("CURSO INSTRUMENTO")) mapaCols.cursoInstrumento = idx;
    else if (upper.includes("NIVEL")) mapaCols.nivel = idx;
    else if (upper.includes("PROFESOR")) {
      profesorCount++;
      if (profesorCount === 1) mapaCols.profesorInstrumento = idx;
      else if (profesorCount === 2) mapaCols.profesorTeorico = idx;
    } else if (upper.includes("CURSO TEORICO")) mapaCols.cursoTeorico = idx;
    else if (upper.includes("PADRES") || upper.includes("APODERADO")) mapaCols.padres = idx;
    else if (upper.includes("MOVIL PADRE")) mapaCols.movilPadre = idx;
    else if (upper.includes("MOVIL MADRE")) mapaCols.movilMadre = idx;
    else if (upper.includes("E-MAIL PADRE")) mapaCols.emailPadre = idx;
    else if (upper.includes("E-MAIL MADRE")) mapaCols.emailMadre = idx;
    else if (upper.includes("DIRECCION")) mapaCols.direccion = idx;
  });

  const palabrasLeyenda = new Set([
    "EGRESADO",
    "RETIRADO",
    "CONGELADO",
    "MATRICULADO",
    "VIOLIN",
    "VIOLA",
    "TROMPETA",
    "FLAUTA TRAVERSA",
    "TROMBON",
    "CLARINETE",
    "OBOE",
    "BECA CLC",
    "BECA PROFESOR",
    "BECA 3° MIEMBRO",
    "FUNCIONARIO",
    "NIETO FUNCIONARIO",
    "HIJO FUNCIONARIO",
    "ALUMNO UBB",
    "HIJO ALUMNO UBB",
  ]);

  const cacheDocentes = await docenteRepo.find({ relations: { persona: true } });

  const resumen = {
    totalFilas: 0,
    alumnosProcesados: 0,
    alumnosNuevos: 0,
    alumnosActualizados: 0,
    matriculasCreadas: 0,
    cursosCreados: 0,
    inscripcionesCreadas: 0,
    prestamosCreados: 0,
    apoderadosVinculados: 0,
    errores: [],
  };

  for (let r = headerIndex + 1; r < rows.length; r++) {
    const fila = rows[r];
    if (!fila || !Array.isArray(fila)) continue;

    const nombres = cleanString(fila[mapaCols.nombres]);
    const apellidoPaterno = cleanString(fila[mapaCols.apellidoPaterno]);
    const apellidoMaterno = cleanString(fila[mapaCols.apellidoMaterno]);
    const rut = normalizarRut(fila[mapaCols.rut]);

    if (!nombres && !rut) continue;
    if (nombres && palabrasLeyenda.has(nombres.toUpperCase()) && !rut) continue;

    resumen.totalFilas++;
    const numFilaExcel = r + 1;

    try {
      const emailVal = cleanString(fila[mapaCols.email])?.toLowerCase() || null;
      const telVal = normalizarTelefono(fila[mapaCols.movil]);
      const dirVal = cleanString(fila[mapaCols.direccion]);
      const fechaNacVal = parseExcelDate(fila[mapaCols.fechaNacimiento]);
      const nacVal = cleanString(fila[mapaCols.nacionalidad]) || "Chilena";

      let persona = null;
      if (rut) {
        persona = await personaRepo.findOne({ where: { rut } });
      }
      if (!persona && emailVal) {
        persona = await personaRepo.findOne({ where: { email: emailVal } });
      }
      if (!persona && nombres) {
        persona = await personaRepo
          .createQueryBuilder("p")
          .where("LOWER(p.nombres) = LOWER(:nom)", { nom: nombres })
          .andWhere("LOWER(COALESCE(p.apellido_paterno, '')) = LOWER(:apPat)", {
            apPat: apellidoPaterno || "",
          })
          .andWhere("LOWER(COALESCE(p.apellido_materno, '')) = LOWER(:apMat)", {
            apMat: apellidoMaterno || "",
          })
          .getOne();
      }

      if (!persona) {
        persona = personaRepo.create({
          nombres: (nombres || "Alumno Sin Nombre").slice(0, 64),
          apellido_paterno: apellidoPaterno ? apellidoPaterno.slice(0, 64) : "",
          apellido_materno: apellidoMaterno ? apellidoMaterno.slice(0, 64) : null,
          rut: rut || null,
          email: emailVal ? emailVal.slice(0, 64) : null,
          telefono: telVal,
          direccion: dirVal ? dirVal.slice(0, 255) : null,
          fecha_nacimiento: fechaNacVal || null,
          nacionalidad: nacVal.slice(0, 64),
        });
        persona = await personaRepo.save(persona);
      } else {
        let huboCambios = false;
        if (!persona.rut && rut) {
          persona.rut = rut;
          huboCambios = true;
        }
        if (!persona.email && emailVal) {
          persona.email = emailVal.slice(0, 64);
          huboCambios = true;
        }
        if (!persona.telefono && telVal) {
          persona.telefono = telVal;
          huboCambios = true;
        }
        if (!persona.direccion && dirVal) {
          persona.direccion = dirVal.slice(0, 255);
          huboCambios = true;
        }
        if (!persona.fecha_nacimiento && fechaNacVal) {
          persona.fecha_nacimiento = fechaNacVal;
          huboCambios = true;
        }
        if (!persona.apellido_materno && apellidoMaterno) {
          persona.apellido_materno = apellidoMaterno.slice(0, 64);
          huboCambios = true;
        }
        if (huboCambios) await personaRepo.save(persona);
      }

      let alumno = await alumnoRepo.findOne({ where: { id_persona: persona.id } });
      const estadoAlumno = normalizarEstado(fila[mapaCols.estado]);
      const fechaIngreso =
        parseExcelDate(fila[mapaCols.fechaIngreso]) ||
        new Date().toISOString().split("T")[0];
      const fechaRetiro = parseExcelDate(fila[mapaCols.fechaRetiro]) || null;

      if (!alumno) {
        alumno = alumnoRepo.create({
          id_persona: persona.id,
          estado: estadoAlumno,
          fecha_ingreso: fechaIngreso,
          fecha_retiro: fechaRetiro,
        });
        alumno = await alumnoRepo.save(alumno);
        resumen.alumnosNuevos++;
      } else {
        alumno.estado = estadoAlumno;
        if (fechaIngreso) alumno.fecha_ingreso = fechaIngreso;
        if (fechaRetiro !== null) alumno.fecha_retiro = fechaRetiro;
        await alumnoRepo.save(alumno);
        resumen.alumnosActualizados++;
      }
      alumno.persona = persona;
      resumen.alumnosProcesados++;

      const { year, periodo } = parsePeriodoEstudios(fila[mapaCols.periodoEstudios]);
      let beneficio = null;
      const nomBeneficio = cleanString(fila[mapaCols.beneficio]);
      if (nomBeneficio && !nomBeneficio.toUpperCase().includes("NINGUN")) {
        beneficio = await findOrCreateBeneficio(nomBeneficio);
      }

      const porcentaje = parsePorcentaje(fila[mapaCols.porcentaje]);
      const montoMensual = parseMonto(fila[mapaCols.montoMensual]);

      let matricula = await matriculaRepo.findOne({
        where: { id_alumno: alumno.id, year, periodo },
      });

      if (!matricula) {
        matricula = matriculaRepo.create({
          id_alumno: alumno.id,
          year,
          periodo,
          id_beneficio: beneficio ? beneficio.id : null,
          porcentaje,
          monto: montoMensual,
          meses_totales: 10,
          meses_pagados: 0,
        });
        matricula = await matriculaRepo.save(matricula);
        resumen.matriculasCreadas++;
      } else {
        matricula.id_beneficio = beneficio ? beneficio.id : matricula.id_beneficio;
        if (porcentaje > 0) matricula.porcentaje = porcentaje;
        if (montoMensual > 0) matricula.monto = montoMensual;
        if (!matricula.meses_totales) matricula.meses_totales = 10;
        await matriculaRepo.save(matricula);
      }

      const rawAgrupacion = cleanString(fila[mapaCols.agrupacion]);
      if (rawAgrupacion && !rawAgrupacion.toUpperCase().includes("NINGUN")) {
        const nombresAgrupaciones = rawAgrupacion
          .split(/[\/,;]/)
          .map((a) => cleanString(a))
          .filter(Boolean);

        for (const nomAgr of nombresAgrupaciones) {
          if (nomAgr.toUpperCase() === "NO") continue;
          const agrupacion = await findOrCreateAgrupacion(nomAgr);
          if (agrupacion && matricula) {
            const existeMatrAgr = await matriculaAgrupacionRepo.findOne({
              where: { id_matricula: matricula.id, id_agrupacion: agrupacion.id },
            });
            if (!existeMatrAgr) {
              await matriculaAgrupacionRepo.save(
                matriculaAgrupacionRepo.create({
                  id_matricula: matricula.id,
                  id_agrupacion: agrupacion.id,
                }),
              );
            }
          }
        }
      }

      const nomCursoInstrumento = cleanString(fila[mapaCols.cursoInstrumento]);
      if (nomCursoInstrumento && !nomCursoInstrumento.toUpperCase().includes("NINGUN")) {
        const nomProfesor = cleanString(fila[mapaCols.profesorInstrumento]);
        const nivelCurso = cleanString(fila[mapaCols.nivel]);
        const docenteInst = nomProfesor
          ? await findOrCreateDocente(nomProfesor, nomCursoInstrumento, cacheDocentes)
          : null;
        const instCatalogo = await findOrCreateInstrumento(nomCursoInstrumento);

        const { curso, nuevo } = await findOrCreateCurso({
          nombre: nomCursoInstrumento,
          tipo: "instrumento",
          year,
          periodo,
          id_docente: docenteInst ? docenteInst.id : null,
          id_instrumento: instCatalogo ? instCatalogo.id : null,
          nivel: nivelCurso,
        });
        if (nuevo) resumen.cursosCreados++;

        const existeIns = await inscripcionRepo.findOne({
          where: { id_curso: curso.id, id_alumno: alumno.id },
        });
        if (!existeIns) {
          await inscripcionRepo.save(
            inscripcionRepo.create({
              id_curso: curso.id,
              id_alumno: alumno.id,
              estado: "Cursando",
              asistencia: 0,
              nota_final: null,
            }),
          );
          resumen.inscripcionesCreadas++;
        }
      }

      const nomCursoTeorico = cleanString(fila[mapaCols.cursoTeorico]);
      if (nomCursoTeorico && !nomCursoTeorico.toUpperCase().includes("NINGUN")) {
        const nomProfesorTeo = cleanString(fila[mapaCols.profesorTeorico]);
        const docenteTeo = nomProfesorTeo
          ? await findOrCreateDocente(nomProfesorTeo, "Teoría Musical", cacheDocentes)
          : null;

        const { curso, nuevo } = await findOrCreateCurso({
          nombre: nomCursoTeorico,
          tipo: "teorico",
          year,
          periodo,
          id_docente: docenteTeo ? docenteTeo.id : null,
          id_instrumento: null,
          nivel: null,
        });
        if (nuevo) resumen.cursosCreados++;

        const existeInsTeo = await inscripcionRepo.findOne({
          where: { id_curso: curso.id, id_alumno: alumno.id },
        });
        if (!existeInsTeo) {
          await inscripcionRepo.save(
            inscripcionRepo.create({
              id_curso: curso.id,
              id_alumno: alumno.id,
              estado: "Cursando",
              asistencia: 0,
              nota_final: null,
            }),
          );
          resumen.inscripcionesCreadas++;
        }
      }

      const instPrestamoNom = cleanString(fila[mapaCols.instrumentoPrestamo]);
      if (
        instPrestamoNom &&
        !instPrestamoNom.toUpperCase().includes("NINGUN") &&
        instPrestamoNom.toUpperCase() !== "NO"
      ) {
        const inst = await findOrCreateInstrumento(instPrestamoNom);
        if (inst) {
          const prestamoActivo = await prestamoRepo.findOne({
            where: {
              id_alumno: alumno.id,
              id_instrumento: inst.id,
              estado: "Prestado",
            },
          });
          if (!prestamoActivo) {
            await prestamoRepo.save(
              prestamoRepo.create({
                id_alumno: alumno.id,
                id_instrumento: inst.id,
                fecha_prestamo: fechaIngreso,
                fecha_devolucion: null,
                estado: "Prestado",
              }),
            );
            resumen.prestamosCreados++;
          }
        }
      }

      const rawNombresPadres = cleanString(fila[mapaCols.padres]);
      const telPadre = cleanString(fila[mapaCols.movilPadre]);
      const telMadre = cleanString(fila[mapaCols.movilMadre]);
      const emailPadre = cleanString(fila[mapaCols.emailPadre]);
      const emailMadre = cleanString(fila[mapaCols.emailMadre]);

      const listaNombresPadres = rawNombresPadres
        ? rawNombresPadres
            .split(/[\/;]|\s+-\s+/)
            .map((n) => cleanString(n))
            .filter(Boolean)
        : [];

      const apoderadosPorRegistrar = [];

      if (listaNombresPadres.length >= 2) {
        apoderadosPorRegistrar.push({
          nombreCompleto: listaNombresPadres[0],
          telefono: telPadre,
          email: emailPadre,
          parentesco: "Padre",
        });
        apoderadosPorRegistrar.push({
          nombreCompleto: listaNombresPadres[1],
          telefono: telMadre,
          email: emailMadre,
          parentesco: "Madre",
        });
      } else if (listaNombresPadres.length === 1) {
        const tieneDatosPadre = Boolean(telPadre || emailPadre);
        const tieneDatosMadre = Boolean(telMadre || emailMadre);

        if (tieneDatosMadre && !tieneDatosPadre) {
          apoderadosPorRegistrar.push({
            nombreCompleto: listaNombresPadres[0],
            telefono: telMadre,
            email: emailMadre,
            parentesco: "Madre",
          });
        } else {
          apoderadosPorRegistrar.push({
            nombreCompleto: listaNombresPadres[0],
            telefono: telPadre || telMadre,
            email: emailPadre || emailMadre,
            parentesco: tieneDatosPadre ? "Padre" : "Tutor",
          });
          if (tieneDatosPadre && tieneDatosMadre) {
            apoderadosPorRegistrar.push({
              nombreCompleto: null,
              telefono: telMadre,
              email: emailMadre,
              parentesco: "Madre",
            });
          }
        }
      } else {
        if (telPadre || emailPadre) {
          apoderadosPorRegistrar.push({
            nombreCompleto: null,
            telefono: telPadre,
            email: emailPadre,
            parentesco: "Padre",
          });
        }
        if (telMadre || emailMadre) {
          apoderadosPorRegistrar.push({
            nombreCompleto: null,
            telefono: telMadre,
            email: emailMadre,
            parentesco: "Madre",
          });
        }
      }

      for (const datosApod of apoderadosPorRegistrar) {
        const vinculadoNuevo = await vincularApoderadoIndividual({
          ...datosApod,
          direccion: dirVal,
          alumno,
          apellidoAlumno: apellidoPaterno || apellidoMaterno,
        });
        if (vinculadoNuevo) resumen.apoderadosVinculados++;
      }
    } catch (err) {
      console.error(`Error en fila ${numFilaExcel}:`, err);
      resumen.errores.push({
        fila: numFilaExcel,
        alumno: nombres || rut || `Fila ${numFilaExcel}`,
        motivo: err.message || "Error al procesar registro",
      });
    }
  }

  return resumen;
}
