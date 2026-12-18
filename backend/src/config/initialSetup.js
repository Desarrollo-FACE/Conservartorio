import bcrypt from "bcrypt";
import { AppDataSource } from "../config/configDB.js";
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
import { MatriculaAlumno } from "../models/matricula_alumno.model.js";
import { Agrupacion } from "../models/agrupacion.model.js";
import { MatriculaAgrupacion } from "../models/matricula_agrupacion.model.js";
import { PrestamoAlumno } from "../models/prestamo_alumno.model.js";

async function encryptPassword(password) {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

export async function createAdmin() {
  try {
    const personaRepo = AppDataSource.getRepository(Persona);
    const usuarioRepo = AppDataSource.getRepository(Usuario);
    const adminRepo = AppDataSource.getRepository(Administrador);
    const instrumentoRepo = AppDataSource.getRepository(Instrumento);
    const beneficioRepo = AppDataSource.getRepository(Beneficio);

    const adminEmail = "admin@admin.com";
    let personaAdmin = await personaRepo.findOne({
      where: { email: adminEmail },
    });

    if (!personaAdmin) {
      personaAdmin = personaRepo.create({
        rut: "11111111-1",
        nombres: "Administrador",
        apellido_paterno: "Principal",
        apellido_materno: "Conservatorio",
        email: adminEmail,
        telefono: "911111111",
        direccion: "Conservatorio de Música UBB",
        nacionalidad: "Chilena",
      });
      personaAdmin = await personaRepo.save(personaAdmin);

      const usuarioAdmin = usuarioRepo.create({
        id_persona: personaAdmin.id,
        password: await encryptPassword("Admin123."),
      });
      await usuarioRepo.save(usuarioAdmin);

      const administrador = adminRepo.create({
        id_persona: personaAdmin.id,
      });
      await adminRepo.save(administrador);

      console.log(
        "=> Usuario Administrador inicial (admin@admin.com / Admin123.) creado correctamente.",
      );
    }

    const beneficiosDefinidos = [
      "Beca CLC",
      "Beca Profesor",
      "Beca 3° Miembro",
      "Funcionario",
      "Nieto Funcionario",
      "Hijo Funcionario",
      "Alumno UBB",
      "Hijo Alumno UBB",
    ];

    for (const nombreBeneficio of beneficiosDefinidos) {
      const existe = await beneficioRepo.findOne({
        where: { nombre: nombreBeneficio },
      });
      if (!existe) {
        await beneficioRepo.save(beneficioRepo.create({ nombre: nombreBeneficio }));
      }
    }
    console.log("=> Catálogo de beneficios verificado/inicializado.");

    const instrumentosDefinidos = [
      { nombre: "Violín", descripcion: "Instrumento de cuerda frotada soprano" },
      { nombre: "Viola", descripcion: "Instrumento de cuerda frotada contralto" },
      { nombre: "Trompeta", descripcion: "Instrumento de viento metal" },
      { nombre: "Flauta traversa", descripcion: "Instrumento de viento madera" },
      { nombre: "Trombón", descripcion: "Instrumento de viento metal con vara" },
      { nombre: "Clarinete", descripcion: "Instrumento de viento madera con lengüeta simple" },
      { nombre: "Oboe", descripcion: "Instrumento de viento madera con doble lengüeta" },
      { nombre: "Piano", descripcion: "Instrumento de teclado y cuerdas percutidas" },
      { nombre: "Guitarra", descripcion: "Instrumento de cuerda pulsada" },
      { nombre: "Percusión", descripcion: "Instrumentos de ritmo y percusión clásica" },
      { nombre: "Canto", descripcion: "Disciplina vocal y técnica lírica/popular" },
    ];

    for (const inst of instrumentosDefinidos) {
      const existe = await instrumentoRepo.findOne({
        where: { nombre: inst.nombre },
      });
      if (!existe) {
        await instrumentoRepo.save(instrumentoRepo.create(inst));
      }
    }
    console.log("=> Catálogo de instrumentos verificado/inicializado.");

    await seedDatabase();
  } catch (error) {
    console.error("Error al ejecutar configuración inicial:", error);
  }
}

async function seedDatabase() {
  const personaRepo = AppDataSource.getRepository(Persona);
  const usuarioRepo = AppDataSource.getRepository(Usuario);
  const docenteRepo = AppDataSource.getRepository(Docente);
  const alumnoRepo = AppDataSource.getRepository(Alumno);
  const apoderadoRepo = AppDataSource.getRepository(Apoderado);
  const apoderadoAlumnoRepo = AppDataSource.getRepository(ApoderadoAlumno);
  const instrumentoRepo = AppDataSource.getRepository(Instrumento);
  const beneficioRepo = AppDataSource.getRepository(Beneficio);
  const cursoRepo = AppDataSource.getRepository(Curso);
  const inscripcionRepo = AppDataSource.getRepository(AlumnoCurso);
  const matriculaRepo = AppDataSource.getRepository(MatriculaAlumno);
  const agrupacionRepo = AppDataSource.getRepository(Agrupacion);
  const matriculaAgrupacionRepo = AppDataSource.getRepository(MatriculaAgrupacion);
  const prestamoRepo = AppDataSource.getRepository(PrestamoAlumno);

  // Si ya existen docentes, asumimos que la semilla ya corrió
  const totalDocentes = await docenteRepo.count();
  if (totalDocentes > 0) {
    // Asegurar que los préstamos existentes cuenten con fecha de devolución
    const prestamosSinFecha = await prestamoRepo.find();
    const fechas = ["2026-07-15", "2026-07-20", "2026-06-30", "2026-05-15", "2025-12-15"];
    let huboCambios = false;
    for (let i = 0; i < prestamosSinFecha.length; i++) {
      if (!prestamosSinFecha[i].fecha_devolucion) {
        prestamosSinFecha[i].fecha_devolucion = fechas[i % fechas.length];
        await prestamoRepo.save(prestamosSinFecha[i]);
        huboCambios = true;
      }
    }
    if (huboCambios) {
      console.log("=> Fechas de devolución asignadas a préstamos existentes.");
    }
    return;
  }

  console.log("=> Generando datos de prueba (seed) con la nueva estructura...");

  const pwdDocente = await encryptPassword("Docente123.");
  const pwdAlumno = await encryptPassword("Alumno123.");

  async function crearPersonaConUsuario(datosPersona, password) {
    const persona = await personaRepo.save(personaRepo.create(datosPersona));
    if (password) {
      await usuarioRepo.save(
        usuarioRepo.create({
          id_persona: persona.id,
          password,
        }),
      );
    }
    return persona;
  }

  const pDocente1 = await crearPersonaConUsuario(
    {
      rut: "22222222-2",
      nombres: "Juan Carlos",
      apellido_paterno: "Pérez",
      apellido_materno: "Soto",
      email: "juan.piano@conservatorio.cl",
      telefono: "922222222",
      direccion: "Av. Libertad 123, Chillán",
      fecha_nacimiento: "1980-03-15",
      nacionalidad: "Chilena",
    },
    pwdDocente,
  );
  const docente1 = await docenteRepo.save(
    docenteRepo.create({ id_persona: pDocente1.id, especialidad: "Piano" }),
  );

  const pDocente2 = await crearPersonaConUsuario(
    {
      rut: "33333333-3",
      nombres: "María Elena",
      apellido_paterno: "González",
      apellido_materno: "Rojas",
      email: "maria.guitarra@conservatorio.cl",
      telefono: "933333333",
      direccion: "Av. Collín 456, Chillán",
      fecha_nacimiento: "1985-07-22",
      nacionalidad: "Chilena",
    },
    pwdDocente,
  );
  const docente2 = await docenteRepo.save(
    docenteRepo.create({ id_persona: pDocente2.id, especialidad: "Guitarra" }),
  );

  const pDocente3 = await crearPersonaConUsuario(
    {
      rut: "66666666-6",
      nombres: "Roberto Antonio",
      apellido_paterno: "Carlos",
      apellido_materno: "Braga",
      email: "roberto.canto@conservatorio.cl",
      telefono: "966666666",
      direccion: "Av. O'Higgins 780, Chillán",
      fecha_nacimiento: "1975-11-05",
      nacionalidad: "Brasileña",
    },
    pwdDocente,
  );
  const docente3 = await docenteRepo.save(
    docenteRepo.create({ id_persona: pDocente3.id, especialidad: "Canto" }),
  );

  const pDocente4 = await crearPersonaConUsuario(
    {
      rut: "77777777-7",
      nombres: "Laura Beatriz",
      apellido_paterno: "Pausini",
      apellido_materno: "Bindi",
      email: "laura.violin@conservatorio.cl",
      telefono: "977777777",
      direccion: "Av. Argentina 320, Chillán",
      fecha_nacimiento: "1974-05-16",
      nacionalidad: "Italiana",
    },
    pwdDocente,
  );
  const docente4 = await docenteRepo.save(
    docenteRepo.create({ id_persona: pDocente4.id, especialidad: "Violín" }),
  );

  const pAlumno1 = await crearPersonaConUsuario(
    {
      rut: "44444444-4",
      nombres: "Lucas Andrés",
      apellido_paterno: "Martínez",
      apellido_materno: "Fuentes",
      email: "lucas@estudiante.cl",
      telefono: "944444444",
      direccion: "Av. Libertad 450, Chillán",
      fecha_nacimiento: "2005-02-14",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumno1 = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pAlumno1.id,
      estado: "Matriculado",
      fecha_ingreso: "2024-03-01",
    }),
  );

  const pAlumno2 = await crearPersonaConUsuario(
    {
      rut: "55555555-5",
      nombres: "Ana Sofía",
      apellido_paterno: "Gómez",
      apellido_materno: "Torres",
      email: "ana@estudiante.cl",
      telefono: "955555555",
      direccion: "Av. Collín 820, Chillán",
      fecha_nacimiento: "2006-08-20",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumno2 = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pAlumno2.id,
      estado: "Matriculado",
      fecha_ingreso: "2024-03-01",
    }),
  );

  const pAlumno3 = await crearPersonaConUsuario(
    {
      rut: "88888888-8",
      nombres: "Pedro Antonio",
      apellido_paterno: "Pascal",
      apellido_materno: "Balmaceda",
      email: "pedro@estudiante.cl",
      telefono: "988888888",
      direccion: "Calle Hollywood 123",
      fecha_nacimiento: "2004-04-02",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumno3 = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pAlumno3.id,
      estado: "Matriculado",
      fecha_ingreso: "2024-03-01",
    }),
  );

  const pAlumno4 = await crearPersonaConUsuario(
    {
      rut: "99999999-9",
      nombres: "Sofía Margarita",
      apellido_paterno: "Vergara",
      apellido_materno: "Ripoll",
      email: "sofia@estudiante.cl",
      telefono: "999999999",
      direccion: "Calle Miramar 456",
      fecha_nacimiento: "2005-07-10",
      nacionalidad: "Colombiana",
    },
    pwdAlumno,
  );
  const alumno4 = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pAlumno4.id,
      estado: "Matriculado",
      fecha_ingreso: "2023-03-01",
    }),
  );

  const pAlumno5 = await crearPersonaConUsuario(
    {
      rut: "10101010-0",
      nombres: "Gabriel José",
      apellido_paterno: "García",
      apellido_materno: "Márquez",
      email: "gabriel@estudiante.cl",
      telefono: "910101010",
      direccion: "Calle Macondo 123",
      fecha_nacimiento: "2003-11-28",
      nacionalidad: "Colombiana",
    },
    pwdAlumno,
  );
  const alumno5 = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pAlumno5.id,
      estado: "Congelado",
      fecha_ingreso: "2023-03-01",
    }),
  );

  const pAlumno6 = await crearPersonaConUsuario(
    {
      rut: "12121212-1",
      nombres: "Valeria Paz",
      apellido_paterno: "Morales",
      apellido_materno: "Pinto",
      email: "valeria@estudiante.cl",
      telefono: "912121212",
      direccion: "Calle Nueva 789",
      fecha_nacimiento: "2007-01-15",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumno6 = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pAlumno6.id,
      estado: "Matriculado",
      fecha_ingreso: "2025-03-01",
    }),
  );

  // Egresados y Retirados
  const pCarlos = await crearPersonaConUsuario(
    {
      rut: "13131313-1",
      nombres: "Carlos Alberto",
      apellido_paterno: "Ruiz",
      apellido_materno: "Méndez",
      email: "carlos.egresado@estudiante.cl",
      telefono: "913131313",
      direccion: "Calle Antigua 321",
      fecha_nacimiento: "2000-03-05",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumnoCarlos = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pCarlos.id,
      estado: "Egresado",
      fecha_ingreso: "2020-03-01",
      fecha_retiro: "2024-12-15",
    }),
  );

  const pDiego = await crearPersonaConUsuario(
    {
      rut: "14141414-1",
      nombres: "Diego Alejandro",
      apellido_paterno: "Soto",
      apellido_materno: "Navarro",
      email: "diego.retirado@estudiante.cl",
      telefono: "914141414",
      direccion: "Pasaje Los Alerces 45",
      fecha_nacimiento: "2006-11-12",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumnoDiego = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pDiego.id,
      estado: "Retirado",
      fecha_ingreso: "2025-03-01",
      fecha_retiro: "2025-06-30",
    }),
  );

  const pValentina = await crearPersonaConUsuario(
    {
      rut: "15151515-1",
      nombres: "Valentina Rocío",
      apellido_paterno: "Herrera",
      apellido_materno: "Lagos",
      email: "valentina.egresada@estudiante.cl",
      telefono: "915151515",
      direccion: "Av. Independencia 830",
      fecha_nacimiento: "1998-06-17",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumnoValentina = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pValentina.id,
      estado: "Egresado",
      fecha_ingreso: "2019-03-01",
      fecha_retiro: "2023-12-15",
    }),
  );

  const pRodrigo = await crearPersonaConUsuario(
    {
      rut: "16161616-1",
      nombres: "Rodrigo Esteban",
      apellido_paterno: "Fuentes",
      apellido_materno: "Castillo",
      email: "rodrigo.egresado@estudiante.cl",
      telefono: "916161616",
      direccion: "Calle Los Nogales 12",
      fecha_nacimiento: "1997-09-23",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumnoRodrigo = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pRodrigo.id,
      estado: "Egresado",
      fecha_ingreso: "2020-03-01",
      fecha_retiro: "2024-12-15",
    }),
  );

  const pIsidora = await crearPersonaConUsuario(
    {
      rut: "17171717-1",
      nombres: "Isidora Belén",
      apellido_paterno: "Valdés",
      apellido_materno: "Reyes",
      email: "isidora.egresada@estudiante.cl",
      telefono: "917171717",
      direccion: "Pasaje El Manzano 5",
      fecha_nacimiento: "1999-12-08",
      nacionalidad: "Chilena",
    },
    pwdAlumno,
  );
  const alumnoIsidora = await alumnoRepo.save(
    alumnoRepo.create({
      id_persona: pIsidora.id,
      estado: "Egresado",
      fecha_ingreso: "2021-03-01",
      fecha_retiro: "2025-12-15",
    }),
  );

  const pPadreLucas = await personaRepo.save(
    personaRepo.create({
      rut: "18181818-1",
      nombres: "Andrés",
      apellido_paterno: "Martínez",
      apellido_materno: "González",
      email: "andres.padre@gmail.com",
      telefono: "918181818",
      direccion: "Av. Libertad 450, Chillán",
      nacionalidad: "Chilena",
    }),
  );
  const apoderadoPadreLucas = await apoderadoRepo.save(
    apoderadoRepo.create({ id_persona: pPadreLucas.id }),
  );

  const pMadreLucas = await personaRepo.save(
    personaRepo.create({
      rut: "19191919-1",
      nombres: "Mónica",
      apellido_paterno: "Fuentes",
      apellido_materno: "Pérez",
      email: "monica.madre@gmail.com",
      telefono: "919191919",
      direccion: "Av. Libertad 450, Chillán",
      nacionalidad: "Chilena",
    }),
  );
  const apoderadoMadreLucas = await apoderadoRepo.save(
    apoderadoRepo.create({ id_persona: pMadreLucas.id }),
  );

  const pMadreAna = await personaRepo.save(
    personaRepo.create({
      rut: "20202020-2",
      nombres: "Claudia",
      apellido_paterno: "Torres",
      apellido_materno: "Vargas",
      email: "claudia.torres@gmail.com",
      telefono: "920202020",
      direccion: "Av. Collín 820, Chillán",
      nacionalidad: "Chilena",
    }),
  );
  const apoderadoMadreAna = await apoderadoRepo.save(
    apoderadoRepo.create({ id_persona: pMadreAna.id }),
  );

  await apoderadoAlumnoRepo.save([
    apoderadoAlumnoRepo.create({
      id_apoderado: apoderadoPadreLucas.id,
      id_alumno: alumno1.id,
      parentesco: "Padre",
    }),
    apoderadoAlumnoRepo.create({
      id_apoderado: apoderadoMadreLucas.id,
      id_alumno: alumno1.id,
      parentesco: "Madre",
    }),
    apoderadoAlumnoRepo.create({
      id_apoderado: apoderadoMadreAna.id,
      id_alumno: alumno2.id,
      parentesco: "Madre",
    }),
  ]);

  const agrupacionOrquesta = await agrupacionRepo.save(
    agrupacionRepo.create({
      nombre: "Orquesta Sinfónica Juvenil",
      descripcion: "Orquesta sinfónica del conservatorio",
      id_docente: docente4.id,
      activa: true,
    }),
  );

  const agrupacionCuerdas = await agrupacionRepo.save(
    agrupacionRepo.create({
      nombre: "Ensamble de Cuerdas",
      descripcion: "Ensamble instrumental de cuerdas frotadas",
      id_docente: docente4.id,
      activa: true,
    }),
  );

  const agrupacionCoro = await agrupacionRepo.save(
    agrupacionRepo.create({
      nombre: "Coro Institucional",
      descripcion: "Coro polifónico del conservatorio",
      id_docente: docente3.id,
      activa: true,
    }),
  );

  const instPiano = await instrumentoRepo.findOne({ where: { nombre: "Piano" } });
  const instGuitarra = await instrumentoRepo.findOne({ where: { nombre: "Guitarra" } });
  const instViolin = await instrumentoRepo.findOne({ where: { nombre: "Violín" } });
  const instCanto = await instrumentoRepo.findOne({ where: { nombre: "Canto" } });
  const instPercusion = await instrumentoRepo.findOne({ where: { nombre: "Percusión" } });
  const instViola = await instrumentoRepo.findOne({ where: { nombre: "Viola" } });
  const instFlauta = await instrumentoRepo.findOne({ where: { nombre: "Flauta traversa" } });

  const cursoPiano = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-101",
      nombre: "Piano Básico",
      descripcion: "Introducción al piano clásico.",
      tipo: "instrumento",
      nivel: "Básico",
      year: 2026,
      periodo: 1,
      id_docente: docente1.id,
      id_instrumento: instPiano?.id || null,
    }),
  );

  const cursoGuitarra = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-102",
      nombre: "Guitarra Acústica",
      descripcion: "Acordes y ritmos principales de la guitarra.",
      tipo: "instrumento",
      nivel: "Básico",
      year: 2026,
      periodo: 1,
      id_docente: docente2.id,
      id_instrumento: instGuitarra?.id || null,
    }),
  );

  const cursoCanto = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-103",
      nombre: "Canto Popular",
      descripcion: "Técnicas de respiración y afinación vocal.",
      tipo: "instrumento",
      nivel: "Básico",
      year: 2026,
      periodo: 1,
      id_docente: docente3.id,
      id_instrumento: instCanto?.id || null,
    }),
  );

  const cursoViolin = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-104",
      nombre: "Violín Nivel I",
      descripcion: "Introducción al violín y técnicas de arco.",
      tipo: "instrumento",
      nivel: "Nivel I",
      year: 2026,
      periodo: 1,
      id_docente: docente4.id,
      id_instrumento: instViolin?.id || null,
    }),
  );

  const cursoSolfeo = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-105",
      nombre: "Teoría Musical y Solfeo",
      descripcion: "Lectura de partituras y teoría musical básica.",
      tipo: "teorico",
      nivel: "Nivel I",
      year: 2026,
      periodo: 1,
      id_docente: docente3.id,
      id_instrumento: null,
    }),
  );

  const cursoPianoAvanzado = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-201",
      nombre: "Piano Intermedio",
      descripcion: "Repertorio clásico y lectura a primera vista.",
      tipo: "instrumento",
      nivel: "Intermedio",
      year: 2026,
      periodo: 2,
      id_docente: docente1.id,
      id_instrumento: instPiano?.id || null,
    }),
  );

  const cursoBateria = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-106",
      nombre: "Batería y Percusión",
      descripcion: "Ritmos básicos y coordinación.",
      tipo: "instrumento",
      nivel: "Básico",
      year: 2026,
      periodo: 2,
      id_docente: docente2.id,
      id_instrumento: instPercusion?.id || null,
    }),
  );

  // Cursos históricos
  const cursoPiano2020 = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-101-2020-2",
      nombre: "Piano Básico",
      descripcion: "Introducción al piano clásico. Semestre 2 2020.",
      tipo: "instrumento",
      nivel: "Básico",
      year: 2020,
      periodo: 2,
      id_docente: docente1.id,
      id_instrumento: instPiano?.id || null,
    }),
  );

  const cursoViolin2020 = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-104-2020-2",
      nombre: "Violín Nivel I",
      descripcion: "Introducción al violín y arco. Semestre 2 2020.",
      tipo: "instrumento",
      nivel: "Nivel I",
      year: 2020,
      periodo: 2,
      id_docente: docente4.id,
      id_instrumento: instViolin?.id || null,
    }),
  );

  const cursoGuitarra2021 = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-102-2021-1",
      nombre: "Guitarra Acústica",
      descripcion: "Guitarra acústica. Semestre 1 2021.",
      tipo: "instrumento",
      nivel: "Básico",
      year: 2021,
      periodo: 1,
      id_docente: docente2.id,
      id_instrumento: instGuitarra?.id || null,
    }),
  );

  const cursoPiano2023 = await cursoRepo.save(
    cursoRepo.create({
      codigo: "MUS-101-2023-1",
      nombre: "Piano Básico",
      descripcion: "Semestre 1 2023.",
      tipo: "instrumento",
      nivel: "Básico",
      year: 2023,
      periodo: 1,
      id_docente: docente1.id,
      id_instrumento: instPiano?.id || null,
    }),
  );

  await inscripcionRepo.save([
    inscripcionRepo.create({ id_curso: cursoPiano.id, id_alumno: alumno1.id, estado: "Cursando", nota_final: 6.2, asistencia: 90 }),
    inscripcionRepo.create({ id_curso: cursoSolfeo.id, id_alumno: alumno1.id, estado: "Cursando", nota_final: 5.8, asistencia: 85 }),
    inscripcionRepo.create({ id_curso: cursoGuitarra.id, id_alumno: alumno2.id, estado: "Cursando", nota_final: 6.8, asistencia: 95 }),
    inscripcionRepo.create({ id_curso: cursoSolfeo.id, id_alumno: alumno2.id, estado: "Cursando", nota_final: 6.5, asistencia: 92 }),
    inscripcionRepo.create({ id_curso: cursoViolin.id, id_alumno: alumno3.id, estado: "Cursando", nota_final: 5.0, asistencia: 80 }),
    inscripcionRepo.create({ id_curso: cursoSolfeo.id, id_alumno: alumno3.id, estado: "Cursando", nota_final: 4.5, asistencia: 75 }),
    inscripcionRepo.create({ id_curso: cursoCanto.id, id_alumno: alumno4.id, estado: "Cursando", nota_final: 6.9, asistencia: 100 }),
    inscripcionRepo.create({ id_curso: cursoPiano.id, id_alumno: alumno5.id, estado: "Reprobado", nota_final: 3.5, asistencia: 50 }),
    inscripcionRepo.create({ id_curso: cursoViolin.id, id_alumno: alumno6.id, estado: "Cursando", nota_final: 5.5, asistencia: 88 }),
    inscripcionRepo.create({ id_curso: cursoSolfeo.id, id_alumno: alumno6.id, estado: "Cursando", nota_final: 6.0, asistencia: 90 }),
    inscripcionRepo.create({ id_curso: cursoPiano2020.id, id_alumno: alumnoCarlos.id, estado: "Aprobado", nota_final: 6.5, asistencia: 95 }),
    inscripcionRepo.create({ id_curso: cursoViolin2020.id, id_alumno: alumnoDiego.id, estado: "Reprobado", nota_final: 3.2, asistencia: 40 }),
    inscripcionRepo.create({ id_curso: cursoViolin2020.id, id_alumno: alumnoValentina.id, estado: "Aprobado", nota_final: 6.7, asistencia: 98 }),
    inscripcionRepo.create({ id_curso: cursoGuitarra2021.id, id_alumno: alumnoRodrigo.id, estado: "Aprobado", nota_final: 6.1, asistencia: 92 }),
    inscripcionRepo.create({ id_curso: cursoPiano2023.id, id_alumno: alumnoIsidora.id, estado: "Aprobado", nota_final: 7.0, asistencia: 100 }),
  ]);

  const bCLC = await beneficioRepo.findOne({ where: { nombre: "Beca CLC" } });
  const bProfe = await beneficioRepo.findOne({ where: { nombre: "Beca Profesor" } });
  const b3ero = await beneficioRepo.findOne({ where: { nombre: "Beca 3° Miembro" } });
  const bFunc = await beneficioRepo.findOne({ where: { nombre: "Funcionario" } });
  const bUBB = await beneficioRepo.findOne({ where: { nombre: "Alumno UBB" } });

  const mLucas = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumno1.id,
      id_beneficio: bCLC?.id || null,
      porcentaje: 50.0,
      monto: 45000,
      meses_pagados: 5,
      year: 2026,
      periodo: 1,
    }),
  );

  const mAna = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumno2.id,
      id_beneficio: b3ero?.id || null,
      porcentaje: 30.0,
      monto: 63000,
      meses_pagados: 10,
      year: 2026,
      periodo: 1,
    }),
  );

  const mPedro = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumno3.id,
      id_beneficio: null,
      porcentaje: 0.0,
      monto: 90000,
      meses_pagados: 3,
      year: 2026,
      periodo: 1,
    }),
  );

  const mSofia = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumno4.id,
      id_beneficio: bUBB?.id || null,
      porcentaje: 50.0,
      monto: 45000,
      meses_pagados: 10,
      year: 2026,
      periodo: 1,
    }),
  );

  const mGabriel = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumno5.id,
      id_beneficio: bFunc?.id || null,
      porcentaje: 50.0,
      monto: 45000,
      meses_pagados: 2,
      year: 2026,
      periodo: 1,
    }),
  );

  const mValeria = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumno6.id,
      id_beneficio: null,
      porcentaje: 0.0,
      monto: 90000,
      meses_pagados: 4,
      year: 2026,
      periodo: 1,
    }),
  );

  const mCarlos = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumnoCarlos.id,
      id_beneficio: bProfe?.id || null,
      porcentaje: 100.0,
      monto: 0,
      meses_pagados: 10,
      year: 2020,
      periodo: 2,
    }),
  );

  const mDiego = await matriculaRepo.save(
    matriculaRepo.create({
      id_alumno: alumnoDiego.id,
      id_beneficio: null,
      porcentaje: 0.0,
      monto: 90000,
      meses_pagados: 1,
      year: 2020,
      periodo: 2,
    }),
  );

  await matriculaRepo.save([
    matriculaRepo.create({
      id_alumno: alumnoValentina.id,
      id_beneficio: bCLC?.id || null,
      porcentaje: 50.0,
      monto: 40000,
      meses_pagados: 10,
      year: 2020,
      periodo: 2,
    }),
    matriculaRepo.create({
      id_alumno: alumnoRodrigo.id,
      id_beneficio: null,
      porcentaje: 0.0,
      monto: 80000,
      meses_pagados: 10,
      year: 2021,
      periodo: 1,
    }),
    matriculaRepo.create({
      id_alumno: alumnoIsidora.id,
      id_beneficio: bProfe?.id || null,
      porcentaje: 100.0,
      monto: 0,
      meses_pagados: 10,
      year: 2023,
      periodo: 1,
    }),
  ]);

  await matriculaAgrupacionRepo.save([
    matriculaAgrupacionRepo.create({
      id_matricula: mLucas.id,
      id_agrupacion: agrupacionCuerdas.id,
    }),
    matriculaAgrupacionRepo.create({
      id_matricula: mAna.id,
      id_agrupacion: agrupacionOrquesta.id,
    }),
    matriculaAgrupacionRepo.create({
      id_matricula: mPedro.id,
      id_agrupacion: agrupacionOrquesta.id,
    }),
    matriculaAgrupacionRepo.create({
      id_matricula: mSofia.id,
      id_agrupacion: agrupacionCoro.id,
    }),
  ]);

  if (instGuitarra && instViolin && instViola && instFlauta) {
    await prestamoRepo.save([
      prestamoRepo.create({
        id_alumno: alumno1.id,
        id_instrumento: instGuitarra.id,
        fecha_prestamo: "2026-03-05",
        fecha_devolucion: "2026-07-15",
        estado: "Prestado",
      }),
      prestamoRepo.create({
        id_alumno: alumno2.id,
        id_instrumento: instViolin.id,
        fecha_prestamo: "2025-08-10",
        fecha_devolucion: "2025-12-15",
        estado: "Devuelto",
      }),
      prestamoRepo.create({
        id_alumno: alumno3.id,
        id_instrumento: instViolin.id,
        fecha_prestamo: "2026-03-10",
        fecha_devolucion: "2026-07-20",
        estado: "Prestado",
      }),
      prestamoRepo.create({
        id_alumno: alumno4.id,
        id_instrumento: instFlauta.id,
        fecha_prestamo: "2026-03-12",
        fecha_devolucion: "2026-06-30",
        estado: "Pendiente",
      }),
      prestamoRepo.create({
        id_alumno: alumno6.id,
        id_instrumento: instViola.id,
        fecha_prestamo: "2026-03-01",
        fecha_devolucion: "2026-05-15",
        estado: "Deudor",
      }),
    ]);
  }

  console.log("=> Datos de prueba (seed) generados correctamente con el nuevo esquema.");
}
