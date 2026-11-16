import * as bootstrap from "bootstrap";
import "../css/style.css";
import "./components/Navbar.js";
import "./components/Sidebar.js";
import { getAuthUser } from "./auth-state.js";
import {
  notificarExito,
  notificarError,
} from "./utils/toast.js";
import { DATATABLES_ES, formatearNombreCompleto } from "./utils/formatters.js";

import jQuery from "jquery";
import DataTable from "datatables.net-bs5";

window.$ = window.jQuery = jQuery;

let tablaCursos;
let modalCurso;
let modoEdicion = false;
let cursoIdActual = null;
let todosLosDocentes = [];
let todosLosInstrumentos = [];

document.addEventListener("DOMContentLoaded", async () => {
  const usuario = await getAuthUser();
  const usuarioRoles = usuario?.roles || [];

  const esAdmin = usuarioRoles.includes("admin");
  const esDocente = usuarioRoles.includes("docente");

  if (!esAdmin && !esDocente) {
    window.location.href = "/";
    return;
  }

  const btnNuevoCurso = document.getElementById("btnNuevoCurso");
  if (!esAdmin && btnNuevoCurso) {
    btnNuevoCurso.style.display = "none";
  }

  const selectTipo = document.getElementById("tipo");
  const selectInstrumento = document.getElementById("selectInstrumento");

  if (selectTipo && selectInstrumento) {
    selectTipo.addEventListener("change", () => {
      if (selectTipo.value === "teorico") {
        selectInstrumento.value = "";
        selectInstrumento.disabled = true;
      } else {
        selectInstrumento.disabled = false;
      }
    });
  }

  try {
    const [resDocentes, resInstrumentos] = await Promise.all([
      fetch("/api/docentes"),
      fetch("/api/instrumentos"),
    ]);

    if (resDocentes.ok) {
      const json = await resDocentes.json();
      todosLosDocentes = json.data || [];

      const selectDocente = document.getElementById("selectDocente");
      selectDocente.innerHTML = `<option value="">-- Sin docente asignado --</option>`;

      todosLosDocentes.forEach((d) => {
        const opt = document.createElement("option");
        opt.value = d.id;
        const p = d.persona || {};
        const nombreCompleto = formatearNombreCompleto(p, "Docente");
        const detalle = d.especialidad || p.rut || p.email || "Docente";
        opt.textContent = `${nombreCompleto} (${detalle})`;
        selectDocente.appendChild(opt);
      });
    }

    if (resInstrumentos.ok && selectInstrumento) {
      const jsonInst = await resInstrumentos.json();
      todosLosInstrumentos = jsonInst.data || [];

      selectInstrumento.innerHTML = `<option value="">-- Sin instrumento --</option>`;
      todosLosInstrumentos.forEach((inst) => {
        const opt = document.createElement("option");
        opt.value = inst.id;
        opt.textContent = inst.nombre;
        selectInstrumento.appendChild(opt);
      });
    }
  } catch (error) {
    console.error("Error al cargar catálogos de cursos:", error);
  }

  modalCurso = new bootstrap.Modal(document.getElementById("modalCurso"));
  const formCurso = document.getElementById("formCurso");

  tablaCursos = new DataTable("#tablaCursos", {
    language: DATATABLES_ES,
    ajax: {
      url: "/api/cursos",
      dataSrc: "data",
      error: function (xhr) {
        if (xhr.status === 403) {
          notificarError("No tienes permiso para ver los cursos.");
        }
      },
    },
    columns: [
      {
        data: "codigo",
        render: (data) => `<span class="badge bg-secondary font-monospace">${data}</span>`,
      },
      {
        data: "nombre",
        render: (data, type, row) => {
          const instNom = row.instrumento?.nombre;
          const subInst = instNom
            ? `<div class="small text-secondary"><i class="fa-solid fa-music me-1 text-primary"></i>${instNom}</div>`
            : "";
          return `<span class="fw-bold text-primary">${data}</span>${subInst}`;
        },
      },
      {
        data: null,
        render: (data, type, row) => {
          const esTeorico = row.tipo === "teorico";
          const tipoLabel = esTeorico ? "Teórico" : "Instrumento";
          const tipoBadge = esTeorico
            ? "bg-info-subtle text-dark border"
            : "bg-primary-subtle text-primary border";
          const nivelHtml = row.nivel
            ? `<div class="small text-muted mt-1">Nivel: <strong class="text-dark">${row.nivel}</strong></div>`
            : "";
          return `<span class="badge ${tipoBadge}">${tipoLabel}</span>${nivelHtml}`;
        },
      },
      {
        data: null,
        render: (data, type, row) => {
          if (row.year && row.periodo) {
            return `<span class="badge bg-light text-dark border"><i class="fa-regular fa-calendar me-1"></i>${row.year} - ${row.periodo}</span>`;
          }
          return '<span class="text-muted small">-</span>';
        },
      },
      {
        data: "docente",
        render: (docente) => {
          if (!docente)
            return '<span class="text-muted small">Sin asignar</span>';
          const p = docente.persona || docente;
          const nombreCompleto = [
            p.nombres,
            p.apellido_paterno,
            p.apellido_materno,
          ]
            .filter(Boolean)
            .join(" ");
          return `<span class="badge bg-info-subtle text-dark border shadow-sm"><i class="fa-solid fa-user-tie me-1"></i>${nombreCompleto}</span>`;
        },
      },
      {
        data: "descripcion",
        render: (data) => {
          if (!data) return '<span class="text-muted small">-</span>';
          return `<span class="text-muted small text-truncate d-inline-block" style="max-width: 250px;" title="${data}">${data}</span>`;
        },
      },
      {
        data: null,
        className: "text-center",
        orderable: false,
        render: (data, type, row) => {
          const rowData = encodeURIComponent(JSON.stringify(row));
          let html = `<a href="/curso-alumnos.html?idCurso=${row.id}" class="btn btn-sm btn-outline-success" title="Gestionar Alumnos"><i class="fa-solid fa-users me-1"></i>Alumnos</a>`;
          if (esAdmin) {
            html += ` <button class="btn btn-sm btn-outline-primary btn-editar" data-row="${rowData}"><i class="fa-solid fa-pen-to-square me-1"></i>Editar</button>`;
            html += ` <button class="btn btn-sm btn-outline-danger btn-eliminar" data-id="${row.id}"><i class="fa-solid fa-trash me-1"></i>Eliminar</button>`;
          }
          return html;
        },
      },
    ],
  });

  document.getElementById("btnNuevoCurso").addEventListener("click", () => {
    modoEdicion = false;
    cursoIdActual = null;
    formCurso.reset();
    document.getElementById("modalTitulo").textContent = "Registrar Curso";
    document.getElementById("tipo").value = "instrumento";
    document.getElementById("nivel").value = "";
    if (selectInstrumento) {
      selectInstrumento.disabled = false;
      selectInstrumento.value = "";
    }
    document.getElementById("year").value = new Date().getFullYear();
    document.getElementById("periodo").value = "1";
    document.getElementById("selectDocente").value = "";
  });

  formCurso.addEventListener("submit", async (e) => {
    e.preventDefault();

    const docenteVal = document.getElementById("selectDocente").value;
    const tipoVal = document.getElementById("tipo").value || "instrumento";
    const nivelVal = document.getElementById("nivel").value.trim() || null;
    const instVal =
      tipoVal === "instrumento" && selectInstrumento?.value
        ? parseInt(selectInstrumento.value, 10)
        : null;

    const cursoData = {
      codigo: document.getElementById("codigo").value.trim(),
      nombre: document.getElementById("nombre").value.trim(),
      tipo: tipoVal,
      nivel: nivelVal,
      id_instrumento: instVal,
      year: parseInt(document.getElementById("year").value, 10),
      periodo: parseInt(document.getElementById("periodo").value, 10),
      id_docente: docenteVal ? parseInt(docenteVal, 10) : null,
      descripcion: document.getElementById("descripcion").value.trim() || null,
    };

    const url = modoEdicion ? `/api/cursos/${cursoIdActual}` : "/api/cursos";
    const method = modoEdicion ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cursoData),
      });

      if (response.ok) {
        modalCurso.hide();
        notificarExito(modoEdicion ? "Curso actualizado exitosamente." : "Curso registrado exitosamente.");
        tablaCursos.ajax.reload(null, false);
      } else {
        const error = await response.json();
        notificarError(error, "Error al guardar curso");
      }
    } catch (error) {
      console.error("Error en la petición:", error);
      notificarError("Error de conexión con el servidor.");
    }
  });

  document
    .querySelector("#tablaCursos tbody")
    .addEventListener("click", async (e) => {
      const btnEditar = e.target.closest(".btn-editar");
      if (btnEditar) {
        modoEdicion = true;
        document.getElementById("modalTitulo").textContent = "Editar Curso";

        const rowData = JSON.parse(
          decodeURIComponent(btnEditar.getAttribute("data-row")),
        );
        cursoIdActual = rowData.id;

        document.getElementById("codigo").value = rowData.codigo || "";
        document.getElementById("nombre").value = rowData.nombre || "";
        const tipoCurso = rowData.tipo || "instrumento";
        document.getElementById("tipo").value = tipoCurso;
        document.getElementById("nivel").value = rowData.nivel || "";

        if (selectInstrumento) {
          selectInstrumento.disabled = tipoCurso === "teorico";
          const idInst = rowData.instrumento?.id || rowData.id_instrumento;
          selectInstrumento.value = idInst ? String(idInst) : "";
        }

        document.getElementById("year").value =
          rowData.year !== undefined && rowData.year !== null
            ? rowData.year
            : new Date().getFullYear();
        document.getElementById("periodo").value =
          rowData.periodo !== undefined && rowData.periodo !== null
            ? String(rowData.periodo)
            : "1";
        document.getElementById("descripcion").value =
          rowData.descripcion || "";

        if (rowData.docente && rowData.docente.id) {
          document.getElementById("selectDocente").value = String(
            rowData.docente.id,
          );
        } else if (rowData.id_docente) {
          document.getElementById("selectDocente").value = String(
            rowData.id_docente,
          );
        } else {
          document.getElementById("selectDocente").value = "";
        }

        modalCurso.show();
      }

      const btnEliminar = e.target.closest(".btn-eliminar");
      if (btnEliminar) {
        const id = btnEliminar.getAttribute("data-id");

        if (confirm("¿Estás seguro de que deseas eliminar este curso?")) {
          try {
            const response = await fetch(`/api/cursos/${id}`, {
              method: "DELETE",
            });

            if (response.ok) {
              notificarExito("Curso eliminado exitosamente.");
              tablaCursos.ajax.reload(null, false);
            } else {
              const error = await response.json();
              notificarError(error, "Error al eliminar curso");
            }
          } catch (error) {
            console.error("Error en la petición:", error);
            notificarError("Error de conexión al eliminar curso.");
          }
        }
      }
    });
});
