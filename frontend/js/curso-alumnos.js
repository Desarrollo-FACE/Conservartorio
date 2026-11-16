import * as bootstrap from "bootstrap";
import "../css/style.css";
import "./components/Navbar.js";
import "./components/Sidebar.js";
import { getAuthUser } from "./auth-state.js";
import {
  notificarExito,
  notificarError,
  notificarAdvertencia,
} from "./utils/toast.js";
import { DATATABLES_ES, formatearFecha, formatearNombreCompleto } from "./utils/formatters.js";

import jQuery from "jquery";
import DataTable from "datatables.net-bs5";

window.$ = window.jQuery = jQuery;

const urlParams = new URLSearchParams(window.location.search);
const idCurso = urlParams.get("idCurso");

let tablaAlumnos;
let modalInscribir;
let modalCalificar;
let modalPrestamo;
let idAlumnoCalificarActual = null;
let cursoData = null;
let listaInstrumentos = [];
let esDocenteOAdmin = false;

document.addEventListener("DOMContentLoaded", async () => {
  if (!idCurso) {
    notificarAdvertencia("No se especificó el curso.");
    window.location.href = "/cursos.html";
    return;
  }

  const usuario = await getAuthUser();
  const usuarioRoles = usuario?.roles || [];

  esDocenteOAdmin = usuarioRoles.includes("admin") || usuarioRoles.includes("docente");

  if (!esDocenteOAdmin) {
    window.location.href = "/";
    return;
  }

  const btnInscribirAlumno = document.getElementById("btnInscribirAlumno");
  if (!esDocenteOAdmin && btnInscribirAlumno) {
    btnInscribirAlumno.style.display = "none";
  }

  modalInscribir = new bootstrap.Modal(
    document.getElementById("modalInscribir"),
  );
  modalCalificar = new bootstrap.Modal(
    document.getElementById("modalCalificar"),
  );
  modalPrestamo = new bootstrap.Modal(
    document.getElementById("modalPrestamo"),
  );

  await cargarInfoCurso();
  await cargarInstrumentos();
  await inicializarTabla();
  await cargarOpcionesAlumnos();

  document
    .getElementById("formInscribir")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const idAlumno = document.getElementById("selectAlumno").value;

      try {
        const res = await fetch(`/api/cursos/${idCurso}/alumnos/${idAlumno}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });

        if (res.ok) {
          modalInscribir.hide();
          notificarExito("Alumno inscrito exitosamente en el curso.");
          await cargarInfoCurso();
          tablaAlumnos.clear().rows.add(cursoData.inscripciones).draw();
          await cargarOpcionesAlumnos();
        } else {
          const err = await res.json();
          notificarError(err, "No se pudo inscribir");
        }
      } catch (error) {
        console.error(error);
        notificarError("Error de conexión al inscribir alumno.");
      }
    });

  document
    .getElementById("formCalificar")
    .addEventListener("submit", async (e) => {
      e.preventDefault();

      const notaValor = document.getElementById("notaFinal").value;
      const nota = notaValor ? parseFloat(notaValor) : null;
      const asistenciaValor = document.getElementById("asistencia").value;
      const asistencia = asistenciaValor ? parseInt(asistenciaValor, 10) : null;
      const estado = document.getElementById("estado").value;

      try {
        const res = await fetch(
          `/api/cursos/${idCurso}/alumnos/${idAlumnoCalificarActual}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nota_final: nota,
              asistencia: asistencia,
              estado: estado,
            }),
          },
        );

        if (res.ok) {
          modalCalificar.hide();
          notificarExito("Calificación y asistencia guardadas correctamente.");
          await cargarInfoCurso();
          tablaAlumnos.clear().rows.add(cursoData.inscripciones).draw();
        } else {
          const err = await res.json();
          notificarError(err, "No se pudo actualizar");
        }
      } catch (error) {
        console.error(error);
        notificarError("Error de conexión al actualizar calificación.");
      }
    });

    document
    .querySelector("#tablaAlumnos tbody")
    .addEventListener("click", async (e) => {
      const btnCalificar = e.target.closest(".btn-calificar");
      if (btnCalificar) {
        const rowData = JSON.parse(
          decodeURIComponent(btnCalificar.getAttribute("data-row")),
        );
        idAlumnoCalificarActual = rowData.id_alumno || rowData.alumno?.id || rowData.usuario?.id;

        const p = rowData.alumno?.persona || rowData.usuario || {};
        const nombreCompleto = [
          p.nombres,
          p.apellido_paterno,
          p.apellido_materno,
        ]
          .filter(Boolean)
          .join(" ");

        document.getElementById("nombreAlumnoCalificar").textContent =
          `Alumno: ${nombreCompleto}`;
        document.getElementById("notaFinal").value =
          rowData.nota_final !== null ? rowData.nota_final : "";
        document.getElementById("asistencia").value =
          rowData.asistencia !== null ? rowData.asistencia : "";
        document.getElementById("estado").value = rowData.estado || "Cursando";

        modalCalificar.show();
      }

      const btnPrestar = e.target.closest(".btn-prestar");
      if (btnPrestar) {
        const idAlumno = btnPrestar.getAttribute("data-idalumno");
        const nombreAlumno = btnPrestar.getAttribute("data-nombre");

        document.getElementById("idAlumnoPrestamo").value = idAlumno;
        document.getElementById("nombreAlumnoPrestamo").textContent = nombreAlumno;

        // Ocultar formulario de nuevo préstamo al abrir
        const contenedorForm = document.getElementById("contenedorFormNuevoPrestamo");
        if (contenedorForm) contenedorForm.classList.add("d-none");

        // Cargar préstamos existentes del alumno
        await cargarPrestamosAlumno(idAlumno);

        modalPrestamo.show();
      }

      const btnRetirar = e.target.closest(".btn-retirar");
      if (btnRetirar) {
        const idAlumno = btnRetirar.getAttribute("data-idalumno") || btnRetirar.getAttribute("data-idusuario");
        const nombreAlumno = btnRetirar.getAttribute("data-nombre");

        if (
          confirm(
            `¿Estás seguro de que deseas retirar a ${nombreAlumno} de este curso?`,
          )
        ) {
          try {
            const res = await fetch(
              `/api/cursos/${idCurso}/alumnos/${idAlumno}`,
              { method: "DELETE" },
            );
            if (res.ok) {
              notificarExito(`Se retiró a ${nombreAlumno} del curso.`);
              await cargarInfoCurso();
              tablaAlumnos.clear().rows.add(cursoData.inscripciones).draw();
              await cargarOpcionesAlumnos();
            } else {
              const err = await res.json();
              notificarError(err, "No se pudo retirar");
            }
          } catch (error) {
            console.error(error);
            notificarError("Error de conexión al retirar alumno.");
          }
        }
      }
    });

  // Controles del formulario de nuevo préstamo dentro del modal
  document
    .getElementById("btnToggleFormNuevoPrestamo")
    ?.addEventListener("click", () => {
      const contenedor = document.getElementById("contenedorFormNuevoPrestamo");
      if (!contenedor) return;
      const estaOculto = contenedor.classList.contains("d-none");
      if (estaOculto) {
        prepararFormularioNuevoPrestamo();
        contenedor.classList.remove("d-none");
      } else {
        contenedor.classList.add("d-none");
      }
    });

  document
    .getElementById("btnCerrarFormNuevoPrestamo")
    ?.addEventListener("click", () => {
      document.getElementById("contenedorFormNuevoPrestamo")?.classList.add("d-none");
    });

  document
    .getElementById("btnCancelarNuevoPrestamo")
    ?.addEventListener("click", () => {
      document.getElementById("contenedorFormNuevoPrestamo")?.classList.add("d-none");
    });

  // Limpiar y resetear al cerrar el modal de préstamos
  document
    .getElementById("modalPrestamo")
    .addEventListener("hidden.bs.modal", () => {
      document.getElementById("formPrestamo").reset();
      document.getElementById("contenedorFormNuevoPrestamo")?.classList.add("d-none");
      document.getElementById("idAlumnoPrestamo").value = "";
      document.getElementById("nombreAlumnoPrestamo").textContent = "Alumno: -";
    });

  document
    .getElementById("contenedorListaPrestamos")
    .addEventListener("click", async (e) => {
      const btnDevolver = e.target.closest(".btn-accion-devolver");
      if (btnDevolver) {
        const idPrestamo = btnDevolver.getAttribute("data-id");
        const idAlumno = document.getElementById("idAlumnoPrestamo").value;
        const fechaHoy = new Date().toISOString().split("T")[0];

        try {
          btnDevolver.disabled = true;
          btnDevolver.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
          const res = await fetch(`/api/prestamos/${idPrestamo}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              estado: "Devuelto",
              fecha_devolucion: fechaHoy,
            }),
          });

          if (res.ok) {
            notificarExito("Devolución de instrumento registrada exitosamente.");
            await cargarPrestamosAlumno(idAlumno);
          } else {
            const err = await res.json();
            notificarError(err, "Error al registrar devolución");
            btnDevolver.disabled = false;
            btnDevolver.innerHTML = `<i class="fa-solid fa-check me-1"></i>Devuelto`;
          }
        } catch (err) {
          console.error("Error al devolver:", err);
          notificarError("Error de red al registrar devolución.");
        }
        return;
      }

      const btnCambiarEstado = e.target.closest(".btn-cambiar-estado");
      if (btnCambiarEstado) {
        e.preventDefault();
        const idPrestamo = btnCambiarEstado.getAttribute("data-id");
        const nuevoEstado = btnCambiarEstado.getAttribute("data-estado");
        const idAlumno = document.getElementById("idAlumnoPrestamo").value;

        try {
          const res = await fetch(`/api/prestamos/${idPrestamo}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ estado: nuevoEstado }),
          });

          if (res.ok) {
            notificarExito(`Estado del préstamo actualizado a "${nuevoEstado}".`);
            await cargarPrestamosAlumno(idAlumno);
          } else {
            const err = await res.json();
            notificarError(err, "Error al cambiar estado");
          }
        } catch (err) {
          console.error("Error al cambiar estado:", err);
          notificarError("Error de red al actualizar estado del préstamo.");
        }
      }
    });

  // Submit del formulario de nuevo préstamo
  document
    .getElementById("formPrestamo")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const idAlumno = parseInt(document.getElementById("idAlumnoPrestamo").value, 10);
      const idInstrumento = parseInt(document.getElementById("selectInstrumentoPrestamo").value, 10);
      const fechaPrestamo = document.getElementById("fechaPrestamo").value;
      const fechaDevolucion = document.getElementById("fechaDevolucion").value || null;
      const estado = document.getElementById("selectEstadoPrestamo").value;

      if (!idAlumno) {
        notificarAdvertencia("No se ha seleccionado el alumno.");
        return;
      }

      if (!idInstrumento) {
        notificarAdvertencia("Por favor seleccione un instrumento del catálogo.");
        return;
      }

      try {
        const res = await fetch("/api/prestamos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id_alumno: idAlumno,
            id_instrumento: idInstrumento,
            fecha_prestamo: fechaPrestamo,
            fecha_devolucion: fechaDevolucion,
            estado: estado,
          }),
        });

        if (res.ok) {
          notificarExito("Préstamo de instrumento registrado exitosamente.");
          document.getElementById("contenedorFormNuevoPrestamo")?.classList.add("d-none");
          document.getElementById("formPrestamo").reset();
          await cargarPrestamosAlumno(idAlumno);
        } else {
          const err = await res.json();
          notificarError(err, "Error al registrar préstamo");
        }
      } catch (error) {
        console.error("Error al registrar préstamo:", error);
        notificarError("Error de red al intentar registrar el préstamo.");
      }
    });
});

async function cargarInfoCurso() {
  try {
    const res = await fetch(`/api/cursos/${idCurso}`);
    if (!res.ok) {
      if (res.status === 403)
        notificarError("No tienes permiso para ver o gestionar este curso.");
      window.location.href = "/cursos.html";
      return;
    }
    const json = await res.json();
    cursoData = json.data;

    if (!cursoData.inscripciones) cursoData.inscripciones = [];

    const periodoStr =
      cursoData.year && cursoData.periodo
        ? ` | Periodo: ${cursoData.year} - ${cursoData.periodo}`
        : "";
    document.getElementById("cursoInfo").textContent =
      `Curso: ${cursoData.nombre} (${cursoData.codigo})${periodoStr}`;
  } catch (error) {
    console.error("Error al obtener info del curso", error);
  }
}

async function inicializarTabla() {
  tablaAlumnos = new DataTable("#tablaAlumnos", {
    language: DATATABLES_ES,
    data: cursoData.inscripciones,
    columns: [
      {
        data: null,
        render: (row) => row.alumno?.persona?.rut || row.usuario?.rut || "N/A",
      },
      {
        data: null,
        render: (row) => {
          const p = row.alumno?.persona || row.usuario;
          if (!p) return "-";
          const nombreCompleto = [
            p.nombres,
            p.apellido_paterno,
            p.apellido_materno,
          ]
            .filter(Boolean)
            .join(" ");
          return `<span class="fw-bold">${nombreCompleto}</span>`;
        },
      },
      {
        data: "estado",
        render: (estado) => {
          let color = "secondary";
          if (estado === "Aprobado") color = "success";
          if (estado === "Reprobado") color = "danger";
          if (estado === "Inscrito") color = "primary";
          if (estado === "Cursando") color = "info text-dark";
          return `<span class="badge bg-${color}">${estado || "Cursando"}</span>`;
        },
      },
      {
        data: "nota_final",
        render: (nota) => {
          if (nota === null || nota === undefined)
            return '<span class="text-muted small">Sin calificar</span>';
          const notaNum = parseFloat(nota);
          const colorTexto =
            notaNum < 4.0 ? "text-danger fw-bold" : "text-success fw-bold";
          return `<span class="${colorTexto}">${notaNum.toFixed(1)}</span>`;
        },
      },
      {
        data: "asistencia",
        render: (asistencia) => {
          if (asistencia === null || asistencia === undefined)
            return '<span class="text-muted small">N/A</span>';
          const badgeClass =
            asistencia >= 75
              ? "bg-success"
              : asistencia >= 50
                ? "bg-warning text-dark"
                : "bg-danger";
          return `<span class="badge ${badgeClass}">${asistencia}%</span>`;
        },
      },
      {
        data: null,
        className: "text-center",
        orderable: false,
        render: (data, type, row) => {
          const rowData = encodeURIComponent(JSON.stringify(row));
          const p = row.alumno?.persona || row.usuario || {};
          const nombreCompleto = [
            p.nombres,
            p.apellido_paterno,
            p.apellido_materno,
          ]
            .filter(Boolean)
            .join(" ");
          const idAlumno = row.id_alumno || row.alumno?.id || row.usuario?.id;
          let html = "";
          if (esDocenteOAdmin) {
            html += `<button class="btn btn-sm btn-outline-primary btn-calificar" data-row="${rowData}"><i class="fa-solid fa-pen-to-square me-1"></i>Calificar</button> `;
            html += `<button class="btn btn-sm btn-outline-success btn-prestar" data-idalumno="${idAlumno}" data-nombre="${nombreCompleto}"><i class="fa-solid fa-guitar me-1"></i>Préstamo</button> `;
            html += `<button class="btn btn-sm btn-outline-danger btn-retirar" data-idalumno="${idAlumno}" data-nombre="${nombreCompleto}"><i class="fa-solid fa-user-minus me-1"></i>Retirar</button>`;
          }
          return html;
        },
      },
    ],
  });
}

async function cargarInstrumentos() {
  try {
    const res = await fetch("/api/instrumentos");
    if (res.ok) {
      const json = await res.json();
      listaInstrumentos = json.data || [];
    }
  } catch (error) {
    console.error("Error al cargar instrumentos:", error);
  }
}

function poblarSelectInstrumentos() {
  const select = document.getElementById("selectInstrumentoPrestamo");
  if (!select) return;
  select.innerHTML = "";

  const idInstCurso = cursoData?.instrumento?.id || cursoData?.id_instrumento;
  let haySeleccionado = false;

  listaInstrumentos.forEach((inst) => {
    const isSelected = idInstCurso && inst.id === idInstCurso;
    if (isSelected) haySeleccionado = true;
    select.innerHTML += `<option value="${inst.id}" ${isSelected ? "selected" : ""}>${inst.nombre}</option>`;
  });

  if (!haySeleccionado) {
    select.insertAdjacentHTML(
      "afterbegin",
      `<option value="" disabled selected>Seleccione un instrumento...</option>`,
    );
  }
}

function prepararFormularioNuevoPrestamo() {
  document.getElementById("formPrestamo").reset();
  document.getElementById("fechaPrestamo").value = new Date().toISOString().split("T")[0];
  document.getElementById("fechaDevolucion").value = "";
  document.getElementById("selectEstadoPrestamo").value = "Prestado";
  poblarSelectInstrumentos();
}

async function cargarPrestamosAlumno(idAlumno) {
  const contenedor = document.getElementById("contenedorListaPrestamos");
  const contador = document.getElementById("contadorPrestamos");
  if (!contenedor) return;

  contenedor.innerHTML = `
    <div class="text-center py-4 text-muted">
      <i class="fa-solid fa-spinner fa-spin me-2"></i>Cargando préstamos...
    </div>
  `;

  try {
    const res = await fetch(`/api/prestamos/alumno/${idAlumno}`);
    if (!res.ok) {
      contenedor.innerHTML = `
        <div class="alert alert-warning py-2 small mb-0">
          <i class="fa-solid fa-triangle-exclamation me-1"></i>No se pudieron cargar los préstamos de este alumno.
        </div>
      `;
      return;
    }

    const json = await res.json();
    const prestamos = json.data || [];

    if (contador) {
      contador.textContent = `${prestamos.length} préstamo${prestamos.length === 1 ? "" : "s"}`;
    }

    if (prestamos.length === 0) {
      contenedor.innerHTML = `
        <div class="text-center py-4 bg-white rounded border">
          <i class="fa-solid fa-guitar text-muted fa-2x mb-2 d-block"></i>
          <p class="text-muted small mb-2">Este alumno no registra préstamos de instrumentos.</p>
          <button type="button" class="btn btn-sm btn-outline-primary" id="btnPrimerPrestamo">
            <i class="fa-solid fa-plus me-1"></i>Asignar primer préstamo
          </button>
        </div>
      `;
      document.getElementById("btnPrimerPrestamo")?.addEventListener("click", () => {
        const contenedorForm = document.getElementById("contenedorFormNuevoPrestamo");
        if (contenedorForm) {
          prepararFormularioNuevoPrestamo();
          contenedorForm.classList.remove("d-none");
        }
      });
      return;
    }

    let html = `
      <table class="table table-hover table-sm align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th>Instrumento</th>
            <th>Fecha Préstamo</th>
            <th>Fecha Devolución</th>
            <th class="text-center">Estado</th>
            <th class="text-end">Acción</th>
          </tr>
        </thead>
        <tbody>
    `;

    prestamos.forEach((p) => {
      const instNom = p.instrumento?.nombre || (typeof p.instrumento === "string" ? p.instrumento : "Instrumento");
      const fechaEnt = p.fecha_prestamo
        ? formatearFecha(p.fecha_prestamo)
        : (p.created_at ? formatearFecha(p.created_at) : "N/A");
      const fechaDev = p.fecha_devolucion
        ? formatearFecha(p.fecha_devolucion)
        : (p.estado === "Devuelto" ? "Registrada" : "-");

      let badgeEstado = '<span class="badge bg-secondary">Sin estado</span>';
      if (p.estado === "Prestado") badgeEstado = '<span class="badge bg-success">Prestado</span>';
      else if (p.estado === "Devuelto") badgeEstado = '<span class="badge bg-secondary">Devuelto</span>';
      else if (p.estado === "Pendiente") badgeEstado = '<span class="badge bg-warning text-dark">Pendiente</span>';
      else if (p.estado === "Deudor") badgeEstado = '<span class="badge bg-danger">Deudor</span>';

      let accionesHtml = "";
      if (p.estado !== "Devuelto") {
        accionesHtml = `
          <div class="d-flex justify-content-end gap-1">
            <button class="btn btn-sm btn-success btn-accion-devolver" data-id="${p.id}" title="Marcar como devuelto hoy">
              <i class="fa-solid fa-check me-1"></i>Devolver
            </button>
            <div class="dropdown">
              <button class="btn btn-sm btn-outline-secondary dropdown-toggle no-caret" type="button" data-bs-toggle="dropdown" data-bs-boundary="viewport" data-bs-popper-config='{"strategy":"fixed"}' aria-expanded="false" title="Cambiar estado">
                <i class="fa-solid fa-ellipsis-vertical"></i>
              </button>
              <ul class="dropdown-menu dropdown-menu-end shadow border-0" style="z-index: 1070;">
                <li><h6 class="dropdown-header small">Cambiar Estado</h6></li>
                ${p.estado !== "Deudor" ? `<li><a class="dropdown-item small text-danger btn-cambiar-estado" href="#" data-id="${p.id}" data-estado="Deudor"><i class="fa-solid fa-circle-exclamation me-2"></i>Marcar Deudor</a></li>` : ""}
                ${p.estado !== "Pendiente" ? `<li><a class="dropdown-item small text-warning btn-cambiar-estado" href="#" data-id="${p.id}" data-estado="Pendiente"><i class="fa-solid fa-clock me-2"></i>Marcar Pendiente</a></li>` : ""}
                ${p.estado !== "Prestado" ? `<li><a class="dropdown-item small text-success btn-cambiar-estado" href="#" data-id="${p.id}" data-estado="Prestado"><i class="fa-solid fa-check me-2"></i>Marcar Prestado</a></li>` : ""}
              </ul>
            </div>
          </div>
        `;
      } else {
        accionesHtml = `<span class="badge bg-light text-muted border">Finalizado</span>`;
      }

      html += `
        <tr>
          <td class="fw-semibold">
            <i class="fa-solid fa-guitar me-1 text-primary"></i>${instNom}
          </td>
          <td class="small">${fechaEnt}</td>
          <td class="small">${fechaDev}</td>
          <td class="text-center">${badgeEstado}</td>
          <td class="text-end">${accionesHtml}</td>
        </tr>
      `;
    });

    html += `</tbody></table>`;
    contenedor.innerHTML = html;
  } catch (err) {
    console.error("Error al obtener préstamos del alumno:", err);
    contenedor.innerHTML = `
      <div class="alert alert-danger py-2 small mb-0">
        <i class="fa-solid fa-circle-xmark me-1"></i>Error de conexión al cargar préstamos.
      </div>
    `;
  }
}

async function cargarOpcionesAlumnos() {
  try {
    const res = await fetch("/api/alumnos");
    if (res.ok) {
      const json = await res.json();
      const todosLosAlumnos = json.data || [];

      const select = document.getElementById("selectAlumno");
      select.innerHTML = `<option value="" disabled selected>Seleccione un alumno...</option>`;

      const idsInscritos = (cursoData.inscripciones || []).map((ins) => ins.id_alumno || ins.alumno?.id);

      const candidatos = todosLosAlumnos.filter((a) => !idsInscritos.includes(a.id));

      if (candidatos.length === 0) {
        select.innerHTML = `<option value="" disabled selected>No hay alumnos disponibles para inscribir.</option>`;
        return;
      }

      candidatos.forEach((a) => {
        const p = a.persona || {};
        const nombreCompleto = formatearNombreCompleto(p);
        select.innerHTML += `<option value="${a.id}">${nombreCompleto} (${p.rut || "Sin RUT"})</option>`;
      });
    }
  } catch (error) {
    console.error("Error al cargar alumnos:", error);
  }
}
