import { AppDataSource } from "../config/configDB.js";
import { Curso } from "../models/curso.model.js";
import { AlumnoCurso } from "../models/alumno_curso.model.js";
import { Alumno } from "../models/alumno.model.js";
import { Docente } from "../models/docente.model.js";

const cursoRepository = AppDataSource.getRepository(Curso);
const inscripcionRepository = AppDataSource.getRepository(AlumnoCurso);
const alumnoRepository = AppDataSource.getRepository(Alumno);
const docenteRepository = AppDataSource.getRepository(Docente);

const relationsCurso = {
  docente: {
    persona: true,
  },
  instrumento: true,
  inscripciones: {
    alumno: {
      persona: true,
    },
  },
};

export async function getCursos(puedeVerTodos = true, idPersona = null) {
  const queryBuilder = cursoRepository
    .createQueryBuilder("curso")
    .leftJoinAndSelect("curso.docente", "docente")
    .leftJoinAndSelect("docente.persona", "personaDocente")
    .leftJoinAndSelect("curso.instrumento", "instrumento")
    .leftJoinAndSelect("curso.inscripciones", "inscripciones")
    .leftJoinAndSelect("inscripciones.alumno", "alumno")
    .leftJoinAndSelect("alumno.persona", "personaAlumno")
    .orderBy("curso.created_at", "DESC");

  if (!puedeVerTodos && idPersona) {
    queryBuilder.where(
      "docente.id_persona = :idPersona OR alumno.id_persona = :idPersona",
      { idPersona },
    );
  }

  return await queryBuilder.getMany();
}

export async function getCursoById(id) {
  return await cursoRepository
    .createQueryBuilder("curso")
    .leftJoinAndSelect("curso.docente", "docente")
    .leftJoinAndSelect("docente.persona", "personaDocente")
    .leftJoinAndSelect("curso.instrumento", "instrumento")
    .leftJoinAndSelect("curso.inscripciones", "inscripciones")
    .leftJoinAndSelect("inscripciones.alumno", "alumno")
    .leftJoinAndSelect("alumno.persona", "personaAlumno")
    .where("curso.id = :id", { id })
    .getOne();
}

export async function createCurso(data) {
  let idDocente = data.id_docente !== undefined ? data.id_docente : null;
  if (!idDocente && data.docente) {
    idDocente = typeof data.docente === "object" ? data.docente.id : data.docente;
  }

  let idInstrumento = data.id_instrumento !== undefined ? data.id_instrumento : null;
  if (!idInstrumento && data.instrumento) {
    idInstrumento = typeof data.instrumento === "object" ? data.instrumento.id : data.instrumento;
  }

  const newCurso = cursoRepository.create({
    codigo: data.codigo,
    nombre: data.nombre,
    descripcion: data.descripcion || null,
    tipo: data.tipo || (idInstrumento ? "instrumento" : "teorico"),
    nivel: data.nivel || null,
    year: Number(data.year),
    periodo: Number(data.periodo),
    id_docente: idDocente,
    id_instrumento: idInstrumento,
  });

  const saved = await cursoRepository.save(newCurso);
  return await getCursoById(saved.id);
}

export async function updateCurso(idCurso, data) {
  const curso = await cursoRepository.findOne({ where: { id: idCurso } });

  if (!curso) {
    throw new Error("Curso no encontrado");
  }

  if (data.codigo !== undefined) curso.codigo = data.codigo;
  if (data.nombre !== undefined) curso.nombre = data.nombre;
  if (data.descripcion !== undefined) curso.descripcion = data.descripcion;
  if (data.tipo !== undefined) curso.tipo = data.tipo;
  if (data.nivel !== undefined) curso.nivel = data.nivel;
  if (data.year !== undefined) curso.year = Number(data.year);
  if (data.periodo !== undefined) curso.periodo = Number(data.periodo);

  if (data.id_docente !== undefined) {
    curso.id_docente = data.id_docente;
  } else if (data.docente !== undefined) {
    curso.id_docente = typeof data.docente === "object" ? data.docente.id : data.docente;
  }

  if (data.id_instrumento !== undefined) {
    curso.id_instrumento = data.id_instrumento;
  } else if (data.instrumento !== undefined) {
    curso.id_instrumento = typeof data.instrumento === "object" ? data.instrumento.id : data.instrumento;
  }

  await cursoRepository.save(curso);
  return await getCursoById(idCurso);
}

export async function deleteCurso(id) {
  const curso = await cursoRepository.findOne({
    where: { id },
    relations: { inscripciones: true },
  });

  if (!curso) {
    const error = new Error("Curso no encontrado.");
    error.statusCode = 404;
    throw error;
  }

  if (curso.inscripciones && curso.inscripciones.length > 0) {
    const error = new Error("No se puede eliminar el curso porque tiene registros asociados.");
    error.statusCode = 409;
    throw error;
  }

  await cursoRepository.delete(id);
  return true;
}

// Inscribir alumno (soporta tanto id_alumno como id_persona)
export async function inscribirAlumno(idCurso, idAlumnoOrPersona) {
  // Resolver id_alumno
  let idAlumno = idAlumnoOrPersona;
  let alumno = await alumnoRepository.findOne({ where: { id: idAlumnoOrPersona } });
  if (!alumno) {
    alumno = await alumnoRepository.findOne({ where: { id_persona: idAlumnoOrPersona } });
    if (alumno) idAlumno = alumno.id;
  }

  if (!alumno) {
    throw new Error("El alumno especificado no existe en el sistema.");
  }

  const existe = await inscripcionRepository.findOne({
    where: { id_curso: idCurso, id_alumno: idAlumno },
  });

  if (existe) {
    throw new Error("El alumno ya está inscrito en este curso.");
  }

  const curso = await cursoRepository.findOne({
    where: { id: idCurso },
    relations: { docente: true },
  });

  if (curso && curso.docente && curso.docente.id_persona === alumno.id_persona) {
    throw new Error("Un docente no puede ser inscrito como alumno de su propio curso.");
  }

  const nuevaInscripcion = inscripcionRepository.create({
    id_curso: idCurso,
    id_alumno: idAlumno,
    estado: "Cursando",
    nota_final: null,
    asistencia: 0,
  });

  return await inscripcionRepository.save(nuevaInscripcion);
}

export async function actualizarNota(idCurso, idAlumnoOrPersona, data) {
  let idAlumno = idAlumnoOrPersona;
  let inscripcion = await inscripcionRepository.findOne({
    where: { id_curso: idCurso, id_alumno: idAlumno },
  });

  if (!inscripcion) {
    const alumno = await alumnoRepository.findOne({ where: { id_persona: idAlumnoOrPersona } });
    if (alumno) {
      idAlumno = alumno.id;
      inscripcion = await inscripcionRepository.findOne({
        where: { id_curso: idCurso, id_alumno: idAlumno },
      });
    }
  }

  if (!inscripcion) {
    throw new Error("El alumno no está inscrito en este curso.");
  }

  if (data.nota_final !== undefined) inscripcion.nota_final = data.nota_final;
  if (data.asistencia !== undefined) inscripcion.asistencia = data.asistencia;
  if (data.estado !== undefined) inscripcion.estado = data.estado;

  return await inscripcionRepository.save(inscripcion);
}

export async function retirarAlumno(idCurso, idAlumnoOrPersona) {
  let idAlumno = idAlumnoOrPersona;
  let alumno = await alumnoRepository.findOne({ where: { id: idAlumnoOrPersona } });
  if (!alumno) {
    alumno = await alumnoRepository.findOne({ where: { id_persona: idAlumnoOrPersona } });
    if (alumno) idAlumno = alumno.id;
  }

  await inscripcionRepository.delete({
    id_curso: idCurso,
    id_alumno: idAlumno,
  });
  return true;
}
