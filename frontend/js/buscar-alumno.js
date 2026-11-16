import "bootstrap";
import "../css/style.css";
import "./components/Navbar.js";
import "./components/Sidebar.js";
import { getAuthUser } from "./auth-state.js";
import { formatearFecha, formatearNombreCompleto } from "./utils/formatters.js";

let todosLosAlumnos = [];
let alumnoSeleccionado = null;

document.addEventListener("DOMContentLoaded", async () => {
  const usuario = await getAuthUser();
  const usuarioRoles = usuario?.roles || [];

  if (!usuarioRoles.includes("admin") && !usuarioRoles.includes("docente")) {
    window.location.href = "/";
    return;
  }

  await cargarDatosAlumnos();

  const urlParams = new URLSearchParams(window.location.search);
  const idParam = urlParams.get("id");
  if (idParam) {
    const idBuscado = parseInt(idParam, 10);
    const alu = todosLosAlumnos.find((a) => a.id === idBuscado);
    if (alu) {
      const inputBusqueda = document.getElementById("inputBusqueda");
      const btnLimpiar = document.getElementById("btnLimpiar");
      const estadoInicial = document.getElementById("estadoInicial");
      const alertaNoEncontrado = document.getElementById("alertaNoEncontrado");
      if (inputBusqueda) inputBusqueda.value = `${alu.nombresCompleto} (${alu.rut})`;
      if (btnLimpiar) btnLimpiar.classList.remove("d-none");
      if (estadoInicial) estadoInicial.classList.add("d-none");
      if (alertaNoEncontrado) alertaNoEncontrado.classList.add("d-none");
      renderizarFichaAlumno(alu);
    }
  }

  const formBuscar = document.getElementById("formBuscarAlumno");
  const inputBusqueda = document.getElementById("inputBusqueda");
  const btnLimpiar = document.getElementById("btnLimpiar");

  formBuscar.addEventListener("submit", (e) => {
    e.preventDefault();
    cerrarSugerencias();
    ejecutarBusqueda(inputBusqueda.value.trim());
  });

  inputBusqueda.addEventListener("input", () => {
    const val = inputBusqueda.value.trim();
    if (val === "") {
      limpiarVista();
    } else {
      btnLimpiar.classList.remove("d-none");
      mostrarSugerencias(val);
    }
  });

  inputBusqueda.addEventListener("focus", () => {
    const val = inputBusqueda.value.trim();
    if (val !== "") {
      mostrarSugerencias(val);
    }
  });

  inputBusqueda.addEventListener("keydown", (e) => {
    const dropdown = document.getElementById("dropdownSugerencias");
    if (!dropdown || dropdown.classList.contains("d-none")) return;

    const items = dropdown.querySelectorAll(".search-suggestion-item");
    if (items.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      indiceSugerenciaActiva = Math.min(
        indiceSugerenciaActiva + 1,
        items.length - 1,
      );
      actualizarItemActivo(items);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      indiceSugerenciaActiva = Math.max(indiceSugerenciaActiva - 1, 0);
      actualizarItemActivo(items);
    } else if (e.key === "Enter") {
      if (indiceSugerenciaActiva >= 0 && items[indiceSugerenciaActiva]) {
        e.preventDefault();
        items[indiceSugerenciaActiva].click();
      }
    } else if (e.key === "Escape") {
      cerrarSugerencias();
    }
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest("#formBuscarAlumno")) {
      cerrarSugerencias();
    }
  });

  btnLimpiar.addEventListener("click", () => {
    inputBusqueda.value = "";
    limpiarVista();
    inputBusqueda.focus();
  });
});

async function cargarDatosAlumnos() {
  try {
    const res = await fetch("/api/alumnos");
    if (!res.ok) {
      throw new Error(`Error al obtener alumnos: ${res.status}`);
    }
    const json = await res.json();
    const alumnos = json.data || [];

    todosLosAlumnos = alumnos.map((alu) => {
      const usr = alu.persona || alu;
      const mats = (alu.matriculas || []).slice();
      mats.sort((a, b) => {
        const ordA = (a.year || 0) * 10 + (a.periodo || 0);
        const ordB = (b.year || 0) * 10 + (b.periodo || 0);
        return ordB - ordA;
      });

      const ultimaMatricula = mats.length > 0 ? mats[0] : null;
      const primeraMatricula = mats.length > 0 ? mats[mats.length - 1] : null;

      const mesesPagados =
        ultimaMatricula && ultimaMatricula.meses_pagados != null
          ? Number(ultimaMatricula.meses_pagados)
          : 0;
      const mesesTotales =
        ultimaMatricula && ultimaMatricula.meses_totales != null
          ? Number(ultimaMatricula.meses_totales)
          : 10;
      const txtMensualidades = `${mesesPagados} de ${mesesTotales}`;

      const inscripciones = (alu.inscripciones || [])
        .filter((ins) => ins && ins.curso)
        .sort((a, b) => {
          const cA = a.curso;
          const cB = b.curso;
          const yearDiff = (cB.year || 0) - (cA.year || 0);
          if (yearDiff !== 0) return yearDiff;
          const perDiff = (cB.periodo || 0) - (cA.periodo || 0);
          if (perDiff !== 0) return perDiff;
          return (cB.id || 0) - (cA.id || 0);
        });

      let cursoMasActual = inscripciones.length > 0 ? inscripciones[0].curso : null;

      const prestamos = (alu.prestamos || [])
        .filter((p) => p && (p.instrumento || p.id_instrumento))
        .map((p) => {
          const instId = p.id_instrumento || p.instrumento?.id;
          const instNom = p.instrumento?.nombre || (typeof p.instrumento === "string" ? p.instrumento : "");
          let cursoMatch = inscripciones.find((ins) => {
            const c = ins.curso;
            if (!c) return false;
            if (instId && (c.id_instrumento === instId || c.instrumento?.id === instId)) return true;
            if (instNom && c.nombre && c.nombre.toLowerCase().includes(instNom.toLowerCase())) return true;
            return false;
          })?.curso;

          if (!cursoMatch && inscripciones.length > 0) {
            cursoMatch = inscripciones[0].curso;
          }

          return {
            ...p,
            curso: p.curso || cursoMatch || null,
          };
        });
      prestamos.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

      let prestamoMasActual = prestamos.length > 0 ? prestamos[0] : null;

      const periodoEstudios =
        cursoMasActual && cursoMasActual.year && cursoMasActual.periodo
          ? `${cursoMasActual.year} - ${cursoMasActual.periodo}`
          : (ultimaMatricula ? `${ultimaMatricula.year} - ${ultimaMatricula.periodo}` : "2026 - 1");

      const nombreCompleto = formatearNombreCompleto(usr);

      const nombreInstrumento = prestamoMasActual
        ? (prestamoMasActual.instrumento?.nombre || prestamoMasActual.instrumento)
        : "Sin préstamo";

      const beneficioNom = ultimaMatricula?.beneficio?.nombre || (typeof ultimaMatricula?.beneficio === "string" ? ultimaMatricula.beneficio : "Sin beneficio");
      const montoMensual =
        ultimaMatricula && ultimaMatricula.monto != null
          ? Number(ultimaMatricula.monto)
          : 0;
      const agrupacionesNombres = (ultimaMatricula?.agrupaciones || [])
        .map((ma) => ma?.agrupacion?.nombre || ma?.nombre)
        .filter(Boolean);

      return {
        id: alu.id,
        rut: usr.rut || "Sin RUT",
        nombres: usr.nombres || "",
        apellido_paterno: usr.apellido_paterno || "",
        apellido_materno: usr.apellido_materno || "",
        nombreCompleto: nombreCompleto || "Sin nombre",
        nombresCompleto: nombreCompleto || "Sin nombre",
        estado: alu.estado || "Matriculado",
        periodoEstudios: periodoEstudios,
        cursoActual: cursoMasActual ? cursoMasActual.nombre : "Sin curso",
        codigoCurso: cursoMasActual ? cursoMasActual.codigo : null,
        instrumentoActual: nombreInstrumento,
        codigoInstrumento: prestamoMasActual ? (prestamoMasActual.instrumento?.id || null) : null,
        mensualidades: txtMensualidades,
        mesesPagados: mesesPagados,
        mesesTotales: mesesTotales,
        beneficio: beneficioNom,
        porcentaje: ultimaMatricula?.porcentaje ?? 0,
        montoMensual: montoMensual,
        agrupaciones: agrupacionesNombres,
        fechaIngreso: alu.fecha_ingreso
          ? formatearFecha(alu.fecha_ingreso)
          : (primeraMatricula?.created_at ? formatearFecha(primeraMatricula.created_at) : "N/A"),
        fechaRetiro: alu.fecha_retiro ? formatearFecha(alu.fecha_retiro) : null,
        fechaNacimiento: usr.fecha_nacimiento
          ? formatearFecha(usr.fecha_nacimiento)
          : "N/A",
        nacionalidad: usr.nacionalidad || "N/A",
        email: usr.email || "N/A",
        telefono: usr.telefono || "N/A",
        direccion: usr.direccion || "N/A",
        inscripciones: inscripciones,
        prestamos: prestamos,
        matriculas: mats,
        apoderados: alu.apoderados || [],
      };
    });
  } catch (error) {
    console.error("Error al cargar datos para búsqueda de alumnos:", error);
  }
}

function normalizarTexto(txt) {
  return (txt || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.\-\s]/g, "");
}

let indiceSugerenciaActiva = -1;

function cerrarSugerencias() {
  const dropdown = document.getElementById("dropdownSugerencias");
  const searchGroup = document.getElementById("searchGroup");
  const inputBusqueda = document.getElementById("inputBusqueda");
  if (dropdown) {
    dropdown.classList.add("d-none");
    dropdown.innerHTML = "";
  }
  if (searchGroup) {
    searchGroup.classList.remove("has-suggestions");
  }
  if (inputBusqueda) {
    inputBusqueda.setAttribute("aria-expanded", "false");
    inputBusqueda.removeAttribute("aria-activedescendant");
  }
  indiceSugerenciaActiva = -1;
}

function actualizarItemActivo(items) {
  const inputBusqueda = document.getElementById("inputBusqueda");
  items.forEach((item, idx) => {
    if (idx === indiceSugerenciaActiva) {
      item.classList.add("active");
      item.setAttribute("aria-selected", "true");
      item.scrollIntoView({ block: "nearest" });
      if (inputBusqueda && item.id) {
        inputBusqueda.setAttribute("aria-activedescendant", item.id);
      }
    } else {
      item.classList.remove("active");
      item.setAttribute("aria-selected", "false");
    }
  });
}

function mostrarSugerencias(termino) {
  const dropdown = document.getElementById("dropdownSugerencias");
  const searchGroup = document.getElementById("searchGroup");
  if (!dropdown) return;

  if (!termino) {
    cerrarSugerencias();
    return;
  }

  const terminoNorm = normalizarTexto(termino);
  const coincidencias = todosLosAlumnos.filter((alu) => {
    const rutNorm = normalizarTexto(alu.rut);
    const nombreNorm = normalizarTexto(alu.nombresCompleto);
    const emailNorm = normalizarTexto(alu.email);

    return (
      rutNorm.includes(terminoNorm) ||
      nombreNorm.includes(terminoNorm) ||
      emailNorm.includes(terminoNorm)
    );
  });

  if (coincidencias.length === 0) {
    dropdown.innerHTML = `
      <div class="px-4 py-3 text-muted small fst-italic">
        <i class="fa-solid fa-circle-question me-2 text-muted"></i>No se encontraron alumnos para "${termino}"
      </div>
    `;
    dropdown.classList.remove("d-none");
    if (searchGroup) searchGroup.classList.add("has-suggestions");
    indiceSugerenciaActiva = -1;
    return;
  }

  dropdown.innerHTML = "";
  indiceSugerenciaActiva = -1;

  coincidencias.slice(0, 10).forEach((alu, index) => {
    let badgeEstado = "bg-secondary";
    if (alu.estado === "Matriculado") badgeEstado = "bg-success";
    else if (alu.estado === "Egresado") badgeEstado = "bg-info text-dark";
    else if (alu.estado === "Congelado") badgeEstado = "bg-warning text-dark";
    else if (alu.estado === "Retirado") badgeEstado = "bg-danger";

    const item = document.createElement("div");
    item.className = "search-suggestion-item";
    item.id = `sugerencia-alumno-${index}`;
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", "false");
    item.setAttribute("data-id", alu.id);
    item.setAttribute("data-index", index);

    const cursoSub =
      alu.cursoActual !== "Sin curso"
        ? `<span class="ms-2 text-secondary fw-normal">• ${alu.cursoActual}</span>`
        : "";

    item.innerHTML = `
      <div class="d-flex align-items-center me-3 text-truncate">
        <i class="fa-solid fa-magnifying-glass text-muted me-3"></i>
        <div class="text-truncate">
          <span class="fw-bold text-dark">${alu.nombresCompleto}</span>
          <span class="small text-muted font-monospace ms-2">(${alu.rut})</span>
          ${cursoSub}
        </div>
      </div>
      <span class="badge ${badgeEstado} px-2 py-1 ms-2 flex-shrink-0">${alu.estado}</span>
    `;

    item.addEventListener("click", () => {
      seleccionarAlumno(alu);
    });

    dropdown.appendChild(item);
  });

  dropdown.classList.remove("d-none");
  if (searchGroup) searchGroup.classList.add("has-suggestions");
  const inputBusqueda = document.getElementById("inputBusqueda");
  if (inputBusqueda) inputBusqueda.setAttribute("aria-expanded", "true");
}

function seleccionarAlumno(alu) {
  const inputBusqueda = document.getElementById("inputBusqueda");
  const btnLimpiar = document.getElementById("btnLimpiar");
  const estadoInicial = document.getElementById("estadoInicial");
  const alertaNoEncontrado = document.getElementById("alertaNoEncontrado");

  inputBusqueda.value = `${alu.nombresCompleto} (${alu.rut})`;
  btnLimpiar.classList.remove("d-none");
  cerrarSugerencias();

  estadoInicial.classList.add("d-none");
  alertaNoEncontrado.classList.add("d-none");

  renderizarFichaAlumno(alu);
}

function ejecutarBusqueda(termino) {
  cerrarSugerencias();

  const estadoInicial = document.getElementById("estadoInicial");
  const alertaNoEncontrado = document.getElementById("alertaNoEncontrado");
  const fichaDetalle = document.getElementById("fichaDetalle");
  const btnLimpiar = document.getElementById("btnLimpiar");

  btnLimpiar.classList.remove("d-none");

  if (!termino) {
    limpiarVista();
    return;
  }

  const terminoNorm = normalizarTexto(termino);

  // Buscar coincidencias
  const coincidencias = todosLosAlumnos.filter((alu) => {
    const rutNorm = normalizarTexto(alu.rut);
    const nombreNorm = normalizarTexto(alu.nombresCompleto);
    const emailNorm = normalizarTexto(alu.email);

    return (
      rutNorm.includes(terminoNorm) ||
      nombreNorm.includes(terminoNorm) ||
      emailNorm.includes(terminoNorm)
    );
  });

  if (coincidencias.length === 0) {
    estadoInicial.classList.add("d-none");
    fichaDetalle.classList.add("d-none");
    alertaNoEncontrado.classList.remove("d-none");
    document.getElementById("mensajeNoEncontrado").textContent =
      `No se encontró ningún alumno con el término "${termino}".`;
    return;
  }

  // Ocultar estados de espera y error
  estadoInicial.classList.add("d-none");
  alertaNoEncontrado.classList.add("d-none");

  // Renderizar la ficha del primer resultado coincidente
  renderizarFichaAlumno(coincidencias[0]);
}

function limpiarVista() {
  document.getElementById("estadoInicial").classList.remove("d-none");
  document.getElementById("alertaNoEncontrado").classList.add("d-none");
  document.getElementById("fichaDetalle").classList.add("d-none");
  document.getElementById("btnLimpiar").classList.add("d-none");
  cerrarSugerencias();
  alumnoSeleccionado = null;
}

function renderizarFichaAlumno(alu) {
  alumnoSeleccionado = alu;
  const fichaDetalle = document.getElementById("fichaDetalle");

  let badgeEstado = "bg-secondary";
  if (alu.estado === "Matriculado") badgeEstado = "bg-success";
  else if (alu.estado === "Egresado") badgeEstado = "bg-info text-dark";
  else if (alu.estado === "Congelado") badgeEstado = "bg-warning text-dark";
  else if (alu.estado === "Retirado") badgeEstado = "bg-danger";

  const porcentajeMensualidades = Math.round(
    (alu.mesesPagados / alu.mesesTotales) * 100,
  );

  // Tabla cursos inscritos
  let cursosHTML = "";
  if (alu.inscripciones && alu.inscripciones.length > 0) {
    cursosHTML = `
      <div class="table-responsive">
        <table class="table table-hover table-sm align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Código</th>
              <th>Asignatura</th>
              <th>Periodo</th>
              <th>Docente</th>
              <th class="text-center">Nota Final</th>
              <th class="text-center">Asistencia</th>
              <th class="text-center">Estado</th>
            </tr>
          </thead>
          <tbody>
    `;
    alu.inscripciones.forEach((ins) => {
      const c = ins.curso || {};
      const notaStr =
        ins.nota_final != null
          ? Number(ins.nota_final).toFixed(1)
          : "Sin calificar";
      const asisStr = ins.asistencia != null ? `${ins.asistencia}%` : "N/A";
      let colorEstado = "bg-secondary";
      if (ins.estado === "Aprobado") colorEstado = "bg-success";
      else if (ins.estado === "Reprobado") colorEstado = "bg-danger";
      else if (ins.estado === "Inscrito") colorEstado = "bg-primary";
      else if (ins.estado === "Cursando") colorEstado = "bg-info text-dark";

      const dp = c.docente?.persona || c.docente;
      const docenteNombre = dp
        ? [dp.nombres, dp.apellido_paterno]
            .filter(Boolean)
            .join(" ")
        : "Sin asignar";

      cursosHTML += `
        <tr>
          <td><span class="badge bg-secondary font-monospace">${c.codigo || "N/A"}</span></td>
          <td class="fw-bold">${c.nombre || "N/A"}</td>
          <td><span class="badge bg-light text-dark border">${c.year && c.periodo ? `${c.year} - ${c.periodo}` : "N/A"}</span></td>
          <td class="small text-muted"><i class="fa-solid fa-user-tie me-1"></i>${docenteNombre}</td>
          <td class="text-center fw-bold ${ins.nota_final >= 4.0 ? "text-success" : ins.nota_final ? "text-danger" : "text-muted"}">${notaStr}</td>
          <td class="text-center"><span class="badge ${ins.asistencia >= 75 ? "bg-success" : ins.asistencia >= 50 ? "bg-warning text-dark" : "bg-danger"}">${asisStr}</span></td>
          <td class="text-center"><span class="badge ${colorEstado}">${ins.estado || "Inscrito"}</span></td>
        </tr>
      `;
    });
    cursosHTML += `</tbody></table></div>`;
  } else {
    cursosHTML = `<p class="text-muted small mb-0 p-3 fst-italic">No registra asignaturas cursadas o inscritas.</p>`;
  }

  // Tabla préstamos de instrumentos
  let prestamosHTML = "";
  if (alu.prestamos && alu.prestamos.length > 0) {
    prestamosHTML = `
      <div class="table-responsive">
        <table class="table table-hover table-sm align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Instrumento</th>
              <th>Curso Asociado</th>
              <th>Fecha Préstamo</th>
              <th>Fecha Devolución</th>
              <th class="text-center">Estado</th>
            </tr>
          </thead>
          <tbody>
    `;
    alu.prestamos.forEach((p) => {
      const instNombre = p.instrumento?.nombre || (typeof p.instrumento === "string" ? p.instrumento : "Instrumento");
      const fechaEnt = p.fecha_prestamo
        ? formatearFecha(p.fecha_prestamo)
        : (p.created_at ? formatearFecha(p.created_at) : "N/A");
      const fechaDev = p.fecha_devolucion
        ? formatearFecha(p.fecha_devolucion)
        : (p.estado === "Devuelto" ? "Registrada" : "-");

      const cursoTexto = p.curso
        ? `<div><span class="fw-semibold text-dark">${p.curso.nombre}</span> <span class="text-muted small">(${p.curso.codigo || "S/C"})</span></div>`
        : `<span class="text-muted fst-italic">Sin curso asignado</span>`;

      let badgeEstado = '<span class="badge bg-secondary">Sin estado</span>';
      if (p.estado === "Prestado") {
        badgeEstado = '<span class="badge bg-success">Prestado</span>';
      } else if (p.estado === "Devuelto") {
        badgeEstado = '<span class="badge bg-secondary">Devuelto</span>';
      } else if (p.estado === "Pendiente") {
        badgeEstado = '<span class="badge bg-warning text-dark">Pendiente</span>';
      } else if (p.estado === "Deudor") {
        badgeEstado = '<span class="badge bg-danger">Deudor</span>';
      } else if (p.estado) {
        badgeEstado = `<span class="badge bg-info text-dark">${p.estado}</span>`;
      }

      prestamosHTML += `
        <tr>
          <td class="fw-bold"><i class="fa-solid fa-guitar me-1 text-primary"></i>${instNombre}</td>
          <td>${cursoTexto}</td>
          <td>${fechaEnt}</td>
          <td>${fechaDev}</td>
          <td class="text-center">${badgeEstado}</td>
        </tr>
      `;
    });
    prestamosHTML += `</tbody></table></div>`;
  } else {
    prestamosHTML = `<p class="text-muted small mb-0 p-3 fst-italic">No registra préstamos de instrumentos.</p>`;
  }

  let apoderadosHTML = "";
  if (alu.apoderados && alu.apoderados.length > 0) {
    apoderadosHTML = `
      <div class="table-responsive">
        <table class="table table-hover table-sm align-middle mb-0">
          <thead class="table-light">
            <tr>
              <th>Nombre Apoderado</th>
              <th>Parentesco</th>
              <th>Teléfono</th>
              <th>Correo Electrónico</th>
            </tr>
          </thead>
          <tbody>
    `;
    alu.apoderados.forEach((rel) => {
      const pApod = rel.apoderado?.persona || rel.persona || {};
      const nomApod =
        [pApod.nombres, pApod.apellido_paterno, pApod.apellido_materno]
          .filter(Boolean)
          .join(" ") || "Sin nombre";
      const parentesco = rel.parentesco || "Tutor";
      const telApod = pApod.telefono || "N/A";
      const emailApod = pApod.email || "N/A";

      apoderadosHTML += `
        <tr>
          <td class="fw-semibold text-dark">${nomApod}</td>
          <td><span class="badge bg-secondary">${parentesco}</span></td>
          <td><i class="fa-solid fa-phone me-1 text-muted" aria-hidden="true"></i>${telApod}</td>
          <td><i class="fa-solid fa-envelope me-1 text-muted" aria-hidden="true"></i>${emailApod}</td>
        </tr>
      `;
    });
    apoderadosHTML += `</tbody></table></div>`;
  } else {
    apoderadosHTML = `<p class="text-muted small mb-0 p-3 fst-italic">No registra padres o apoderados vinculados.</p>`;
  }

  const agrupacionesBadges =
    alu.agrupaciones && alu.agrupaciones.length > 0
      ? alu.agrupaciones
          .map(
            (ag) =>
              `<span class="badge bg-info-subtle text-dark border me-1">${ag}</span>`,
          )
          .join("")
      : `<span class="text-muted">Sin agrupación</span>`;

  const montoMensualTexto =
    alu.montoMensual != null
      ? `$${Number(alu.montoMensual).toLocaleString("es-CL")}`
      : "$0";

  const bloqueFechaRetiro =
    alu.fechaRetiro || alu.estado === "Egresado" || alu.estado === "Retirado"
      ? `
        <div class="col-sm-6">
          <label class="text-muted small mb-0 d-block">Fecha Egreso / Retiro</label>
          <span class="fw-semibold text-dark mt-1 d-block">${alu.fechaRetiro || "Sin registro"}</span>
        </div>
      `
      : "";

  fichaDetalle.innerHTML = `
    <!-- Tarjeta Principal: Cabecera con Datos Clave -->
    <div class="card shadow-sm border-0 mb-4 overflow-hidden">
      <div class="card-body p-4 bg-white">
        <div class="d-flex flex-wrap justify-content-between align-items-center">
          <div class="d-flex align-items-center mb-2 mb-md-0">
            <div class="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center me-3" style="width: 64px; height: 64px;">
              <i class="fa-solid fa-user-graduate fs-2"></i>
            </div>
            <div>
              <h3 class="m-0 text-primary fw-bold">${alu.nombresCompleto}</h3>
              <div class="mt-1">
                <span class="badge bg-secondary font-monospace me-2"><i class="fa-solid fa-id-card me-1"></i>${alu.rut}</span>
                <span class="badge ${badgeEstado} px-3 py-1"><i class="fa-solid fa-circle-dot me-1"></i>${alu.estado}</span>
              </div>
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2">
            <span class="badge bg-primary-subtle text-primary border px-3 py-2 fs-6">
              <i class="fa-solid fa-book-open me-1"></i>${alu.cursoActual}
            </span>
            <span class="badge bg-warning-subtle text-dark border px-3 py-2 fs-6">
              <i class="fa-solid fa-guitar me-1"></i>${alu.instrumentoActual}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bloques de Información -->
    <div class="row g-4 mb-4">
      <!-- Datos Personales -->
      <div class="col-lg-6">
        <div class="card shadow-sm border-0 h-100">
          <div class="card-header bg-white py-3 border-bottom">
            <h5 class="m-0 fw-bold text-primary">
              <i class="fa-solid fa-user me-2"></i>Datos Personales
            </h5>
          </div>
          <div class="card-body p-4">
            <div class="row g-3">
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Nombres</label>
                <span class="fw-semibold text-dark">${alu.nombres}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Apellido Paterno</label>
                <span class="fw-semibold text-dark">${alu.apellido_paterno || "N/A"}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Apellido Materno</label>
                <span class="fw-semibold text-dark">${alu.apellido_materno || "N/A"}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">RUT</label>
                <span class="fw-semibold font-monospace">${alu.rut}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Fecha de Nacimiento</label>
                <span class="fw-semibold">${alu.fechaNacimiento}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Nacionalidad</label>
                <span class="fw-semibold">${alu.nacionalidad}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Teléfono</label>
                <span class="fw-semibold"><i class="fa-solid fa-phone me-1 text-muted"></i>${alu.telefono}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Email</label>
                <span class="fw-semibold"><i class="fa-solid fa-envelope me-1 text-muted"></i>${alu.email}</span>
              </div>
              <div class="col-12">
                <label class="text-muted small mb-0 d-block">Dirección</label>
                <span class="fw-semibold"><i class="fa-solid fa-location-dot me-1 text-muted"></i>${alu.direccion}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Datos Académicos y Arancelarios -->
      <div class="col-lg-6">
        <div class="card shadow-sm border-0 h-100">
          <div class="card-header bg-white py-3 border-bottom">
            <h5 class="m-0 fw-bold text-primary">
              <i class="fa-solid fa-graduation-cap me-2"></i>Matrícula y Arancel
            </h5>
          </div>
          <div class="card-body p-4">
            <div class="row g-3">
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Periodo de Estudios</label>
                <span class="badge bg-light text-dark border fs-6 mt-1">${alu.periodoEstudios}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Fecha Primer Ingreso</label>
                <span class="fw-semibold text-dark mt-1 d-block">${alu.fechaIngreso}</span>
              </div>
              ${bloqueFechaRetiro}
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Beneficio Asignado</label>
                <span class="fw-semibold text-dark">${alu.beneficio}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">% Descuento / Beca</label>
                <span class="badge bg-primary fs-6 mt-1">${alu.porcentaje}%</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Monto Mensual</label>
                <span class="fw-semibold text-dark mt-1 d-block">${montoMensualTexto}</span>
              </div>
              <div class="col-sm-6">
                <label class="text-muted small mb-0 d-block">Agrupación Musical</label>
                <div class="mt-1">${agrupacionesBadges}</div>
              </div>
              <div class="col-12 pt-3 border-top mt-3">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="fw-bold text-dark">Mensualidades al Día:</span>
                  <span class="badge ${alu.mesesPagados >= alu.mesesTotales ? "bg-success" : alu.mesesPagados >= Math.ceil(alu.mesesTotales / 2) ? "bg-warning text-dark" : "bg-danger"} fs-6">
                    ${alu.mensualidades} (${porcentajeMensualidades}%)
                  </span>
                </div>
                <div class="progress" style="height: 12px;">
                  <div
                    class="progress-bar ${porcentajeMensualidades >= 100 ? "bg-success" : porcentajeMensualidades >= 50 ? "bg-warning" : "bg-danger"}" 
                    role="progressbar" 
                    style="width: ${porcentajeMensualidades}%" 
                    aria-valuenow="${porcentajeMensualidades}" 
                    aria-valuemin="0" 
                    aria-valuemax="100">
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card shadow-sm border-0 mb-4">
      <div class="card-header bg-white py-3 border-bottom">
        <h5 class="m-0 fw-bold text-primary">
          <i class="fa-solid fa-users me-2" aria-hidden="true"></i>Padres y Apoderados
        </h5>
      </div>
      <div class="card-body p-0">
        ${apoderadosHTML}
      </div>
    </div>

    <div class="card shadow-sm border-0 mb-4">
      <div class="card-header bg-white py-3 border-bottom">
        <h5 class="m-0 fw-bold text-primary">
          <i class="fa-solid fa-book-bookmark me-2" aria-hidden="true"></i>Historial de Cursos e Inscripciones
        </h5>
      </div>
      <div class="card-body p-0">
        ${cursosHTML}
      </div>
    </div>

    <div class="card shadow-sm border-0 mb-4">
      <div class="card-header bg-white py-3 border-bottom">
        <h5 class="m-0 fw-bold text-primary">
          <i class="fa-solid fa-guitar me-2" aria-hidden="true"></i>Préstamos de Instrumentos
        </h5>
      </div>
      <div class="card-body p-0">
        ${prestamosHTML}
      </div>
    </div>
  `;

  fichaDetalle.classList.remove("d-none");
}
