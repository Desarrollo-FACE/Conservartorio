import "bootstrap";
import "../css/style.css";
import "./components/Navbar.js";
import "./components/Sidebar.js";
import { getAuthUser } from "./auth-state.js";
import { notificarExito, notificarError, notificarWarning } from "./utils/toast.js";
import { DATATABLES_ES, formatearFecha, calcularEdad } from "./utils/formatters.js";
import jQuery from "jquery";
import DataTable from "datatables.net-bs5";

window.$ = window.jQuery = jQuery;

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has("idCurso")) {
  window.location.href = `/curso-alumnos.html?${urlParams.toString()}`;
}

let tablaInstancia = null;

document.addEventListener("DOMContentLoaded", async () => {
  const usuario = await getAuthUser();
  const usuarioRoles = usuario?.roles || [];
  const esAdmin = usuarioRoles.includes("admin");

  if (!usuarioRoles.includes("admin") && !usuarioRoles.includes("docente")) {
    window.location.href = "/";
    return;
  }

  const selector = document.getElementById("selectorTablaAlumnos");
  const contenedorTabla = document.getElementById("contenedorTablaAlumnos");

  const columnasComunes = [
    {
      data: "fecha_ingreso",
      title: "Fecha de Ingreso",
    },
    {
      data: "periodo_estudios",
      title: "Periodo de Estudios",
    },
    {
      data: "nombres",
      title: "Nombres",
    },
    {
      data: "apellido_paterno",
      title: "Apellido Paterno",
      defaultContent: "-",
    },
    {
      data: "apellido_materno",
      title: "Apellido Materno",
      defaultContent: "-",
    },
    {
      data: "cedula",
      title: "Cédula de Identidad",
    },
    {
      data: "fecha_nacimiento",
      title: "Fecha de Nacimiento",
    },
    {
      data: "edad",
      title: "Edad",
      className: "text-center",
    },
    {
      data: "nacionalidad",
      title: "Nacionalidad",
      defaultContent: "N/A",
    },
    {
      data: "tipo_beneficio",
      title: "Tipo de Beneficio",
      defaultContent: "Ninguno",
    },
    {
      data: "porcentaje_beneficio",
      title: "%",
      className: "text-center",
    },
    {
      data: "curso_instrumento",
      title: "Curso Instrumento",
      render: (data, type, row) => {
        if (type === "display") {
          const curso = row.curso_nombre || "Sin curso";
          const inst = row.instrumento_nombre;
          if (inst) {
            return `<div><span class="fw-semibold text-dark">${curso}</span></div><div class="text-secondary small"><i class="fa-solid fa-music me-1 text-primary"></i>${inst}</div>`;
          }
          if (curso !== "Sin curso") {
            return `<div><span class="fw-semibold text-dark">${curso}</span></div><div class="text-muted small fst-italic">Sin instrumento asignado</div>`;
          }
          return `<span class="text-muted">No disponible</span>`;
        }
        return data;
      },
    },
  ];

  function procesarDatosAlumnos(matriculas, filtrarSoloMatriculados = true) {
    const alumnosMap = new Map();

    matriculas.forEach((mat) => {
      if (!mat.alumno) return;
      if (filtrarSoloMatriculados && mat.alumno.estado !== "Matriculado") return;

      const idAlumno = mat.alumno.id;
      if (!alumnosMap.has(idAlumno)) {
        alumnosMap.set(idAlumno, {
          todas: [],
          alumno: mat.alumno,
        });
      }
      alumnosMap.get(idAlumno).todas.push(mat);
    });

    const datosProcesados = [];

    alumnosMap.forEach((datos) => {
      datos.todas.sort((a, b) => {
        const orderA = (a.year || 0) * 10 + (a.periodo || 0);
        const orderB = (b.year || 0) * 10 + (b.periodo || 0);
        return orderA - orderB;
      });

      const primeraMatricula = datos.todas[0];
      const ultimaMatricula = datos.todas[datos.todas.length - 1];
      const alu = datos.alumno;
      const usr = alu.persona || alu;

      const edadCalculada = calcularEdad(usr.fecha_nacimiento);

      const mesesPagados =
        ultimaMatricula.meses_pagados != null
          ? Number(ultimaMatricula.meses_pagados)
          : 0;
      const mesesTotales =
        ultimaMatricula.meses_totales != null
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

      let cursoMasActual = null;
      if (inscripciones.length > 0) {
        cursoMasActual = inscripciones[0].curso;
      }

      const prestamos = (alu.prestamos || []).filter((p) => p && p.instrumento);
      prestamos.sort((a, b) => {
        const dateDiff = new Date(b.created_at || 0) - new Date(a.created_at || 0);
        if (dateDiff !== 0) return dateDiff;
        return (b.id || 0) - (a.id || 0);
      });

      const prestamoMasActual = prestamos.length > 0 ? prestamos[0] : null;

      const nombreCurso = cursoMasActual ? cursoMasActual.nombre : "Sin curso";
      const nombreInstrumento = prestamoMasActual
        ? (prestamoMasActual.instrumento?.nombre || prestamoMasActual.instrumento)
        : null;

      const periodoEstudios =
        cursoMasActual && cursoMasActual.year && cursoMasActual.periodo
          ? `${cursoMasActual.year} - ${cursoMasActual.periodo}`
          : `${ultimaMatricula.year || 2026} - ${ultimaMatricula.periodo || 1}`;

      const fechaIngresoFormatted = alu.fecha_ingreso
        ? formatearFecha(alu.fecha_ingreso)
        : (primeraMatricula.created_at ? formatearFecha(primeraMatricula.created_at) : "N/A");

      const nombreBeneficio = ultimaMatricula.beneficio?.nombre || (typeof ultimaMatricula.beneficio === "string" ? ultimaMatricula.beneficio : "Ninguno");

      datosProcesados.push({
        id: alu.id,
        estado: alu.estado || "Sin estado",
        mensualidades: txtMensualidades,
        meses_pagados: mesesPagados,
        meses_totales: mesesTotales,
        fecha_ingreso: fechaIngresoFormatted,
        periodo_estudios: periodoEstudios,
        nombres: usr.nombres || "Sin nombre",
        apellido_paterno: usr.apellido_paterno || "",
        apellido_materno: usr.apellido_materno || "",
        cedula: usr.rut || "Sin RUT",
        fecha_nacimiento: formatearFecha(usr.fecha_nacimiento),
        edad: edadCalculada,
        nacionalidad: usr.nacionalidad || "N/A",
        tipo_beneficio: nombreBeneficio,
        porcentaje_beneficio: ultimaMatricula.porcentaje
          ? `${ultimaMatricula.porcentaje}%`
          : "0%",
        curso_nombre: nombreCurso,
        instrumento_nombre: nombreInstrumento,
        curso_instrumento: nombreInstrumento
          ? `${nombreCurso} (${nombreInstrumento})`
          : nombreCurso,
      });
    });

    return datosProcesados;
  }

  async function cargarVistaMatriculados() {
    try {
      const res = await fetch("/api/matriculas");

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Error del Servidor: ${res.status} - ${errorText}`);
      }

      const json = await res.json();
      const matriculas = json.data;

      if (!Array.isArray(matriculas)) {
        throw new Error("El backend no devolvió un arreglo en json.data");
      }

      const datosProcesados = procesarDatosAlumnos(matriculas, true);

      contenedorTabla.innerHTML = `
        <div class="table-responsive">
          <table id="tablaAlumnosDinamica" class="table table-hover w-100 align-middle">
          </table>
        </div>
      `;

      if (tablaInstancia) {
        tablaInstancia.destroy();
      }

      tablaInstancia = new DataTable("#tablaAlumnosDinamica", {
        data: datosProcesados,
        language: DATATABLES_ES,
        createdRow: (row, data) => {
          row.setAttribute("data-id", data.id);
          row.setAttribute("tabindex", "0");
          row.setAttribute("role", "link");
          row.setAttribute(
            "aria-label",
            `Ver ficha de ${data.nombres || ""} ${data.apellido_paterno || ""}`.trim(),
          );
          row.style.cursor = "pointer";
        },
        columns: [
          {
            data: "mensualidades",
            title: "Mensualidades",
            className: "text-center",
            render: (data, type, row) => {
              if (type === "display") {
                const pagados = row.meses_pagados ?? 0;
                const totales = row.meses_totales ?? 10;
                let badgeClass = "bg-danger";
                if (pagados >= totales) {
                  badgeClass = "bg-success";
                } else if (pagados >= Math.ceil(totales / 2)) {
                  badgeClass = "bg-warning text-dark";
                }
                return `<span class="badge ${badgeClass}">${data}</span>`;
              }
              if (type === "sort") {
                return row.meses_pagados ?? 0;
              }
              return data;
            },
          },
          ...columnasComunes,
        ],
      });
    } catch (error) {
      console.error("Error completo en consola:", error);
      contenedorTabla.innerHTML = `
        <div class="alert alert-danger text-start">
          <h5 class="fw-bold"><i class="fa-solid fa-triangle-exclamation"></i> Detalle del error:</h5>
          <p class="mb-0">${error.message}</p>
        </div>
      `;
    }
  }

  async function cargarVistaHistorico() {
    try {
      const res = await fetch("/api/matriculas");

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Error del Servidor: ${res.status} - ${errorText}`);
      }

      const json = await res.json();
      const matriculas = json.data;

      if (!Array.isArray(matriculas)) {
        throw new Error("El backend no devolvió un arreglo en json.data");
      }

      const datosProcesados = procesarDatosAlumnos(matriculas, false);

      contenedorTabla.innerHTML = `
        <div class="table-responsive">
          <table id="tablaAlumnosDinamica" class="table table-hover w-100 align-middle">
          </table>
        </div>
      `;

      if (tablaInstancia) {
        tablaInstancia.destroy();
      }

      tablaInstancia = new DataTable("#tablaAlumnosDinamica", {
        data: datosProcesados,
        language: DATATABLES_ES,
        createdRow: (row, data) => {
          row.setAttribute("data-id", data.id);
          row.setAttribute("tabindex", "0");
          row.setAttribute("role", "link");
          row.setAttribute(
            "aria-label",
            `Ver ficha de ${data.nombres || ""} ${data.apellido_paterno || ""}`.trim(),
          );
          row.style.cursor = "pointer";
        },
        columns: [
          {
            data: "estado",
            title: "Estado",
            className: "text-center",
            render: (data, type) => {
              if (type === "display") {
                const estado = data || "Sin estado";
                let badgeClass = "bg-secondary";
                if (estado === "Matriculado") badgeClass = "bg-success";
                else if (estado === "Egresado") badgeClass = "bg-primary";
                else if (estado === "Congelado") badgeClass = "bg-warning text-dark";
                else if (estado === "Retirado") badgeClass = "bg-danger";
                return `<span class="badge ${badgeClass}">${estado}</span>`;
              }
              return data;
            },
          },
          ...columnasComunes,
        ],
      });
    } catch (error) {
      console.error("Error completo en consola:", error);
      contenedorTabla.innerHTML = `
        <div class="alert alert-danger text-start">
          <h5 class="fw-bold"><i class="fa-solid fa-triangle-exclamation"></i> Detalle del error:</h5>
          <p class="mb-0">${error.message}</p>
        </div>
      `;
    }
  }

  async function cargarVistaPrestamos() {
    try {
      const [resPrestamos, resMatriculas] = await Promise.all([
        fetch("/api/prestamos"),
        fetch("/api/matriculas"),
      ]);

      if (!resPrestamos.ok) {
        const errorText = await resPrestamos.text();
        throw new Error(`Error al obtener préstamos: ${resPrestamos.status} - ${errorText}`);
      }
      if (!resMatriculas.ok) {
        const errorText = await resMatriculas.text();
        throw new Error(`Error al obtener matrículas: ${resMatriculas.status} - ${errorText}`);
      }

      const jsonPrestamos = await resPrestamos.json();
      const jsonMatriculas = await resMatriculas.json();
      const prestamos = jsonPrestamos.data;
      const matriculas = jsonMatriculas.data;

      if (!Array.isArray(prestamos)) {
        throw new Error("El backend no devolvió un arreglo de préstamos en json.data");
      }

      const ultimaMatriculaMap = new Map();
      if (Array.isArray(matriculas)) {
        matriculas.forEach((mat) => {
          if (!mat.alumno) return;
          const idAlumno = mat.alumno.id;
          const actual = ultimaMatriculaMap.get(idAlumno);
          const ordenNuevo = (mat.year || 0) * 10 + (mat.periodo || 0);
          const ordenActual = actual ? (actual.year || 0) * 10 + (actual.periodo || 0) : -1;
          if (!actual || ordenNuevo >= ordenActual) {
            ultimaMatriculaMap.set(idAlumno, mat);
          }
        });
      }

      const datosProcesados = prestamos.map((prestamo) => {
        const alu = prestamo.alumno;
        if (!alu) return null;
        const usr = alu.persona || alu;

        const edadCalculada = calcularEdad(usr.fecha_nacimiento);

        const aluInscripciones = alu.inscripciones || [];
        let curso = prestamo.curso;
        if (!curso && aluInscripciones.length > 0) {
          const instId = prestamo.id_instrumento || prestamo.instrumento?.id;
          const instNom = prestamo.instrumento?.nombre || "";
          const match = aluInscripciones.find((ins) => {
            const c = ins.curso;
            if (!c) return false;
            if (instId && (c.id_instrumento === instId || c.instrumento?.id === instId)) return true;
            if (instNom && c.nombre && c.nombre.toLowerCase().includes(instNom.toLowerCase())) return true;
            return false;
          });
          curso = match ? match.curso : aluInscripciones[0].curso;
        }

        const ultimaMatricula = ultimaMatriculaMap.get(alu.id);
        const nombreCurso = curso ? curso.nombre : "Sin curso";
        const periodoEstudios =
          curso && curso.year && curso.periodo
            ? `${curso.year} - ${curso.periodo}`
            : (ultimaMatricula ? `${ultimaMatricula.year} - ${ultimaMatricula.periodo}` : "-");

        const tipoBeneficio = ultimaMatricula?.beneficio?.nombre || (typeof ultimaMatricula?.beneficio === "string" ? ultimaMatricula?.beneficio : "Ninguno");
        const porcentajeBeneficio = ultimaMatricula?.porcentaje
          ? `${ultimaMatricula.porcentaje}%`
          : "0%";

        const nombreInstrumento = prestamo.instrumento?.nombre || prestamo.instrumento || null;

        return {
          id: alu.id,
          estado_prestamo: prestamo.estado || "Sin estado",
          fecha_ingreso: formatearFecha(prestamo.fecha_prestamo || prestamo.created_at, "-"),
          periodo_estudios: periodoEstudios,
          nombres: usr.nombres || "Sin nombre",
          apellido_paterno: usr.apellido_paterno || "",
          apellido_materno: usr.apellido_materno || "",
          cedula: usr.rut || "Sin RUT",
          fecha_nacimiento: formatearFecha(usr.fecha_nacimiento),
          edad: edadCalculada,
          nacionalidad: usr.nacionalidad || "N/A",
          tipo_beneficio: tipoBeneficio,
          porcentaje_beneficio: porcentajeBeneficio,
          curso_nombre: nombreCurso,
          instrumento_nombre: nombreInstrumento,
          curso_instrumento: nombreInstrumento
            ? `${nombreCurso} (${nombreInstrumento})`
            : nombreCurso,
        };
      }).filter(Boolean);

      contenedorTabla.innerHTML = `
        <div class="table-responsive">
          <table id="tablaAlumnosDinamica" class="table table-hover w-100 align-middle">
          </table>
        </div>
      `;

      if (tablaInstancia) {
        tablaInstancia.destroy();
      }

      tablaInstancia = new DataTable("#tablaAlumnosDinamica", {
        data: datosProcesados,
        language: DATATABLES_ES,
        createdRow: (row, data) => {
          row.setAttribute("data-id", data.id);
          row.setAttribute("tabindex", "0");
          row.setAttribute("role", "link");
          row.setAttribute(
            "aria-label",
            `Ver ficha de ${data.nombres || ""} ${data.apellido_paterno || ""}`.trim(),
          );
          row.style.cursor = "pointer";
        },
        columns: [
          {
            data: "estado_prestamo",
            title: "Estado Préstamo",
            className: "text-center",
            render: (data, type) => {
              if (type === "display") {
                const estado = data || "Sin estado";
                let badgeClass = "bg-secondary";
                if (estado === "Prestado") badgeClass = "bg-success";
                else if (estado === "Pendiente") badgeClass = "bg-warning text-dark";
                else if (estado === "Deudor") badgeClass = "bg-danger";
                return `<span class="badge ${badgeClass}">${estado}</span>`;
              }
              return data;
            },
          },
          {
            data: "fecha_ingreso",
            title: "Fecha Préstamo",
          },
          {
            data: "periodo_estudios",
            title: "Periodo de Estudios",
          },
          {
            data: "nombres",
            title: "Nombres",
          },
          {
            data: "apellido_paterno",
            title: "Apellido Paterno",
            defaultContent: "-",
          },
          {
            data: "apellido_materno",
            title: "Apellido Materno",
            defaultContent: "-",
          },
          {
            data: "cedula",
            title: "Cédula de Identidad",
          },
          {
            data: "fecha_nacimiento",
            title: "Fecha de Nacimiento",
          },
          {
            data: "edad",
            title: "Edad",
            className: "text-center",
          },
          {
            data: "nacionalidad",
            title: "Nacionalidad",
            defaultContent: "N/A",
          },
          {
            data: "tipo_beneficio",
            title: "Tipo de Beneficio",
            defaultContent: "Ninguno",
          },
          {
            data: "porcentaje_beneficio",
            title: "%",
            className: "text-center",
            defaultContent: "0%",
          },
          {
            data: "curso_instrumento",
            title: "Curso Instrumento",
            render: (data, type, row) => {
              if (type === "display") {
                const curso = row.curso_nombre || "Sin curso";
                const inst = row.instrumento_nombre;
                if (inst) {
                  return `<div><span class="fw-semibold text-dark">${curso}</span></div><div class="text-secondary small"><i class="fa-solid fa-music me-1 text-primary"></i>${inst}</div>`;
                }
                if (curso !== "Sin curso") {
                  return `<div><span class="fw-semibold text-dark">${curso}</span></div><div class="text-muted small fst-italic">Sin instrumento</div>`;
                }
                return `<span class="text-muted">No disponible</span>`;
              }
              return data;
            },
          },
        ],
      });
    } catch (error) {
      console.error("Error completo en consola:", error);
      contenedorTabla.innerHTML = `
        <div class="alert alert-danger text-start">
          <h5 class="fw-bold"><i class="fa-solid fa-triangle-exclamation"></i> Detalle del error:</h5>
          <p class="mb-0">${error.message}</p>
        </div>
      `;
    }
  }

  if (selector) {
    selector.addEventListener("change", (e) => {
      if (e.target.value === "matriculados") {
        cargarVistaMatriculados();
      } else if (e.target.value === "historico") {
        cargarVistaHistorico();
      } else if (e.target.value === "con_prestamo") {
        cargarVistaPrestamos();
      }
    });
  }

  contenedorTabla.addEventListener("click", (e) => {
    if (e.target.closest("button, a, input, select")) return;
    const fila = e.target.closest("tr[data-id]");
    if (fila) {
      const id = fila.getAttribute("data-id");
      window.location.href = `/buscar-alumno.html?id=${id}`;
    }
  });

  contenedorTabla.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest("button, a, input, select")) return;
    const fila = e.target.closest("tr[data-id]");
    if (fila) {
      e.preventDefault();
      const id = fila.getAttribute("data-id");
      window.location.href = `/buscar-alumno.html?id=${id}`;
    }
  });

  // Carga de datos desde Excel deshabilitada temporalmente
  const btnAbrirModal = document.getElementById("btnAbrirModalCargaExcel");
  if (btnAbrirModal) {
    btnAbrirModal.classList.add("d-none");
  }

  const dropZone = document.getElementById("dropZoneExcel");
  const inputExcel = document.getElementById("inputArchivoExcel");
  const contenidoNormal = document.getElementById("dropZoneContenidoNormal");
  const archivoSeleccionado = document.getElementById("dropZoneArchivoSeleccionado");
  const nombreArchivoSpan = document.getElementById("nombreArchivoSeleccionado");
  const tamanoArchivoSpan = document.getElementById("tamanoArchivoSeleccionado");
  const btnQuitar = document.getElementById("btnQuitarArchivo");
  const btnIniciarCarga = document.getElementById("btnIniciarCargaExcel");
  const estadoProgreso = document.getElementById("estadoCargaProgreso");
  const contenedorResultados = document.getElementById("contenedorResultadosCarga");
  const modalElement = document.getElementById("modalCargaExcel");

  let archivoActual = null;
  let cargadoExitosamente = false;

  function resetearModalCarga() {
    archivoActual = null;
    cargadoExitosamente = false;
    if (inputExcel) inputExcel.value = "";
    if (dropZone) dropZone.classList.remove("d-none", "dragover");
    if (contenidoNormal) contenidoNormal.classList.remove("d-none");
    if (archivoSeleccionado) archivoSeleccionado.classList.add("d-none");
    if (estadoProgreso) estadoProgreso.classList.add("d-none");
    if (contenedorResultados) contenedorResultados.classList.add("d-none");
    if (btnIniciarCarga) {
      btnIniciarCarga.disabled = true;
      btnIniciarCarga.className = "btn btn-success text-white";
      btnIniciarCarga.innerHTML = '<i class="fa-solid fa-upload me-1"></i>Subir y Procesar';
    }
    const contenedorErrores = document.getElementById("contenedorErroresFilas");
    if (contenedorErrores) contenedorErrores.classList.add("d-none");
    const bodyErrores = document.getElementById("tablaErroresFilasBody");
    if (bodyErrores) bodyErrores.innerHTML = "";
  }

  if (modalElement) {
    modalElement.addEventListener("hidden.bs.modal", () => {
      resetearModalCarga();
    });
  }

  function seleccionarArchivo(file) {
    if (!file) return;
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      notificarWarning("Por favor selecciona un archivo con extensión .xlsx o .xls");
      return;
    }
    archivoActual = file;
    if (nombreArchivoSpan) nombreArchivoSpan.textContent = file.name;
    if (tamanoArchivoSpan) {
      const kb = (file.size / 1024).toFixed(1);
      tamanoArchivoSpan.textContent = `${kb} KB`;
    }
    if (contenidoNormal) contenidoNormal.classList.add("d-none");
    if (archivoSeleccionado) archivoSeleccionado.classList.remove("d-none");
    if (contenedorResultados) contenedorResultados.classList.add("d-none");
    cargadoExitosamente = false;
    if (btnIniciarCarga) {
      btnIniciarCarga.disabled = false;
      btnIniciarCarga.className = "btn btn-success text-white";
      btnIniciarCarga.innerHTML = '<i class="fa-solid fa-upload me-1"></i>Subir y Procesar';
    }
  }

  if (dropZone && inputExcel) {
    dropZone.addEventListener("click", (e) => {
      if (e.target.closest("#btnQuitarArchivo")) return;
      inputExcel.click();
    });

    dropZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.closest("#btnQuitarArchivo")) return;
        e.preventDefault();
        inputExcel.click();
      }
    });

    inputExcel.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        seleccionarArchivo(e.target.files[0]);
      }
    });

    dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });

    dropZone.addEventListener("dragleave", () => {
      dropZone.classList.remove("dragover");
    });

    dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        seleccionarArchivo(e.dataTransfer.files[0]);
      }
    });
  }

  if (btnQuitar) {
    btnQuitar.addEventListener("click", (e) => {
      e.stopPropagation();
      resetearModalCarga();
    });
  }

  if (btnIniciarCarga) {
    btnIniciarCarga.addEventListener("click", async () => {
      if (cargadoExitosamente) {
        resetearModalCarga();
        return;
      }

      if (!archivoActual) return;

      const formData = new FormData();
      formData.append("archivo", archivoActual);

      if (dropZone) dropZone.classList.add("d-none");
      if (estadoProgreso) estadoProgreso.classList.remove("d-none");
      if (contenedorResultados) contenedorResultados.classList.add("d-none");
      btnIniciarCarga.disabled = true;
      btnIniciarCarga.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status"></span>Procesando...';

      try {
        const response = await fetch("/api/carga-datos/alumnos", {
          method: "POST",
          body: formData,
        });

        const resData = await response.json();

        if (response.ok) {
          cargadoExitosamente = true;
          const resultado = resData.data || {};
          notificarExito(resData.message || "Carga de datos completada exitosamente.");

          if (estadoProgreso) estadoProgreso.classList.add("d-none");
          if (contenedorResultados) contenedorResultados.classList.remove("d-none");

          btnIniciarCarga.disabled = false;
          btnIniciarCarga.className = "btn btn-outline-success";
          btnIniciarCarga.innerHTML = '<i class="fa-solid fa-rotate-left me-1"></i>Cargar otro archivo';

          const textoResumen = document.getElementById("textoResumenProcesados");
          if (textoResumen) {
            textoResumen.textContent = `Se procesaron ${resultado.alumnosProcesados || 0} alumnos a partir de ${resultado.totalFilas || 0} filas evaluadas.`;
          }

          const elNuevos = document.getElementById("resumenAlumnosNuevos");
          if (elNuevos) elNuevos.textContent = resultado.alumnosNuevos || 0;
          const elActualizados = document.getElementById("resumenAlumnosActualizados");
          if (elActualizados) elActualizados.textContent = resultado.alumnosActualizados || 0;
          const elCursos = document.getElementById("resumenCursosCreados");
          if (elCursos) elCursos.textContent = resultado.cursosCreados || 0;
          const elInscripciones = document.getElementById("resumenInscripciones");
          if (elInscripciones) elInscripciones.textContent = resultado.inscripcionesCreadas || 0;
          const elPrestamos = document.getElementById("resumenPrestamos");
          if (elPrestamos) elPrestamos.textContent = resultado.prestamosCreados || 0;
          const elApoderados = document.getElementById("resumenApoderados");
          if (elApoderados) elApoderados.textContent = resultado.apoderadosVinculados || 0;

          const contenedorErrores = document.getElementById("contenedorErroresFilas");
          const bodyErrores = document.getElementById("tablaErroresFilasBody");
          if (resultado.errores && resultado.errores.length > 0) {
            if (contenedorErrores) contenedorErrores.classList.remove("d-none");
            if (bodyErrores) {
              bodyErrores.innerHTML = resultado.errores
                .map(
                  (err) => `
                    <tr>
                      <td class="fw-bold text-muted">${err.fila}</td>
                      <td>${err.alumno || "-"}</td>
                      <td class="text-danger">${err.motivo}</td>
                    </tr>
                  `,
                )
                .join("");
            }
          } else {
            if (contenedorErrores) contenedorErrores.classList.add("d-none");
          }

          if (selector) {
            if (selector.value === "matriculados") cargarVistaMatriculados();
            else if (selector.value === "historico") cargarVistaHistorico();
            else if (selector.value === "con_prestamo") cargarVistaPrestamos();
          }
        } else {
          notificarError(resData, "Error en carga de datos");
          if (estadoProgreso) estadoProgreso.classList.add("d-none");
          if (dropZone) dropZone.classList.remove("d-none");
          btnIniciarCarga.disabled = false;
          btnIniciarCarga.className = "btn btn-success text-white";
          btnIniciarCarga.innerHTML = '<i class="fa-solid fa-upload me-1"></i>Reintentar Carga';
        }
      } catch (err) {
        console.error("Error en la petición de carga de datos:", err);
        notificarError("Error de conexión al subir el archivo Excel.");
        if (estadoProgreso) estadoProgreso.classList.add("d-none");
        if (dropZone) dropZone.classList.remove("d-none");
        btnIniciarCarga.disabled = false;
        btnIniciarCarga.className = "btn btn-success text-white";
        btnIniciarCarga.innerHTML = '<i class="fa-solid fa-upload me-1"></i>Reintentar Carga';
      }
    });
  }

  cargarVistaMatriculados();
});
