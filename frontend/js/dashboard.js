import "bootstrap";
import "../css/style.css";
import "./components/Navbar.js";
import "./components/Sidebar.js";
import { getAuthUser } from "./auth-state.js";

document.addEventListener("DOMContentLoaded", async () => {
  const usuario = await getAuthUser();
  if (!usuario) {
    window.location.href = "/login.html";
    return;
  }

  const roles = usuario.roles || [];
  const esAdmin = roles.includes("admin");
  const esDocente = roles.includes("docente");

  const subtitulo = document.getElementById("subtituloBienvenida");
  if (subtitulo && usuario.nombres) {
    const nombreCompleto = [usuario.nombres, usuario.apellido_paterno]
      .filter(Boolean)
      .join(" ");
    subtitulo.textContent = `Sesión iniciada como ${nombreCompleto}.`;
  }

  const accionesHeader = document.getElementById("accionesRapidasHeader");
  if (accionesHeader) {
    let botonesHtml = "";
    if (esAdmin || esDocente) {
      botonesHtml += `
        <a href="/cursos.html" class="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1">
          <i class="fa-solid fa-book" aria-hidden="true"></i> Gestionar Cursos
        </a>
      `;
    }
    if (esAdmin) {
      botonesHtml += `
        <a href="/buscar-alumno.html" class="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Buscar Alumno
        </a>
        <a href="/alumnos.html" class="btn btn-primary btn-sm d-inline-flex align-items-center gap-1">
          <i class="fa-solid fa-user-graduate" aria-hidden="true"></i> Nómina de Alumnos
        </a>
      `;
    }
    accionesHeader.innerHTML = botonesHtml;
  }

  const contenedor = document.getElementById("contenidoDashboard");
  if (!contenedor) return;

  try {
    const promesas = [fetch("/api/cursos")];
    if (esAdmin || esDocente) {
      promesas.push(fetch("/api/alumnos"), fetch("/api/prestamos"));
    }

    const respuestas = await Promise.all(promesas);
    const jsonCursos = respuestas[0]?.ok ? await respuestas[0].json() : { data: [] };
    const cursos = Array.isArray(jsonCursos.data) ? jsonCursos.data : [];

    let alumnos = [];
    let prestamos = [];

    if (esAdmin || esDocente) {
      const jsonAlumnos = respuestas[1]?.ok ? await respuestas[1].json() : { data: [] };
      const jsonPrestamos = respuestas[2]?.ok ? await respuestas[2].json() : { data: [] };
      alumnos = Array.isArray(jsonAlumnos.data) ? jsonAlumnos.data : [];
      prestamos = Array.isArray(jsonPrestamos.data) ? jsonPrestamos.data : [];
    }

    const alumnosMatriculados = alumnos.filter((a) => a.estado === "Matriculado").length;
    const prestamosActivos = prestamos.filter((p) => p.estado !== "Devuelto").length;

    const filasCursos = cursos.slice(0, 8).map((c) => {
      const p = c.docente?.persona || c.docente;
      const nombreDocente = p
        ? [p.nombres, p.apellido_paterno].filter(Boolean).join(" ")
        : "Sin asignar";
      const totalInscritos = Array.isArray(c.inscripciones) ? c.inscripciones.length : 0;
      const nivelStr = c.nivel ? `<span class="text-muted small ms-1">(${c.nivel})</span>` : "";
      const accionCurso =
        esAdmin || esDocente
          ? `<a href="/curso-alumnos.html?idCurso=${c.id}" class="btn btn-sm btn-outline-primary">Ver nómina</a>`
          : `<span class="badge bg-light text-dark border">${c.year} - ${c.periodo}</span>`;

      return `
        <tr>
          <td><span class="badge bg-secondary font-monospace">${c.codigo}</span></td>
          <td><span class="fw-semibold text-dark">${c.nombre}</span>${nivelStr}</td>
          <td><span class="badge bg-light text-dark border">${c.year} - ${c.periodo}</span></td>
          <td class="small text-muted">${nombreDocente}</td>
          <td class="text-center fw-semibold">${totalInscritos}</td>
          <td class="text-end">${accionCurso}</td>
        </tr>
      `;
    });

    const tablaCursosHtml =
      cursos.length > 0
        ? `
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Curso</th>
                  <th>Periodo</th>
                  <th>Docente</th>
                  <th class="text-center">Inscritos</th>
                  <th class="text-end">Acción</th>
                </tr>
              </thead>
              <tbody>
                ${filasCursos.join("")}
              </tbody>
            </table>
          </div>
        `
        : `
          <div class="p-4 text-center text-muted">
            <p class="mb-2">No hay cursos registrados actualmente.</p>
            ${esAdmin ? '<a href="/cursos.html" class="btn btn-sm btn-primary">Registrar primer curso</a>' : ""}
          </div>
        `;

    const panelLateralHtml =
      esAdmin || esDocente
        ? `
          <div class="col-lg-4">
            <div class="card border-0 shadow-sm mb-4">
              <div class="card-header py-3">
                <h5 class="m-0 fw-bold text-dark fs-6">Estado General</h5>
              </div>
              <ul class="list-group list-group-flush">
                <li class="list-group-item d-flex justify-content-between align-items-center py-3">
                  <div>
                    <span class="fw-semibold text-dark d-block">Alumnos Matriculados</span>
                    <small class="text-muted">De ${alumnos.length} registrados en histórico</small>
                  </div>
                  <span class="fs-5 fw-bold text-primary">${alumnosMatriculados}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between align-items-center py-3">
                  <div>
                    <span class="fw-semibold text-dark d-block">Cursos Registrados</span>
                    <small class="text-muted">Asignaturas teóricas y de instrumento</small>
                  </div>
                  <span class="fs-5 fw-bold text-dark">${cursos.length}</span>
                </li>
                <li class="list-group-item d-flex justify-content-between align-items-center py-3">
                  <div>
                    <span class="fw-semibold text-dark d-block">Instrumentos en Préstamo</span>
                    <small class="text-muted">Préstamos activos o pendientes</small>
                  </div>
                  <span class="fs-5 fw-bold text-dark">${prestamosActivos}</span>
                </li>
              </ul>
            </div>

            ${
              esAdmin
                ? `
            <div class="card border-0 shadow-sm">
              <div class="card-header py-3">
                <h5 class="m-0 fw-bold text-dark fs-6">Accesos Administrativos</h5>
              </div>
              <div class="list-group list-group-flush">
                <a href="/alumnos.html" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3">
                  <span><i class="fa-solid fa-file-excel text-success me-2" aria-hidden="true"></i>Nómina y Carga de Datos Excel</span>
                  <i class="fa-solid fa-chevron-right text-muted small" aria-hidden="true"></i>
                </a>
                <a href="/buscar-alumno.html" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3">
                  <span><i class="fa-solid fa-id-card text-primary me-2" aria-hidden="true"></i>Expediente Individual de Alumno</span>
                  <i class="fa-solid fa-chevron-right text-muted small" aria-hidden="true"></i>
                </a>
                <a href="/usuarios.html" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3">
                  <span><i class="fa-solid fa-users-gear text-secondary me-2" aria-hidden="true"></i>Cuentas de Acceso y Roles</span>
                  <i class="fa-solid fa-chevron-right text-muted small" aria-hidden="true"></i>
                </a>
              </div>
            </div>
            `
                : ""
            }
          </div>
        `
        : "";

    contenedor.innerHTML = `
      <div class="row g-4">
        <div class="${esAdmin || esDocente ? "col-lg-8" : "col-12"}">
          <div class="card border-0 shadow-sm">
            <div class="card-header py-3 d-flex justify-content-between align-items-center">
              <h5 class="m-0 fw-bold text-dark fs-6">Cursos Recientes</h5>
              ${
                esAdmin || esDocente
                  ? '<a href="/cursos.html" class="small fw-semibold text-decoration-none">Ver todos los cursos</a>'
                  : ""
              }
            </div>
            <div class="card-body p-0">
              ${tablaCursosHtml}
            </div>
          </div>
        </div>
        ${panelLateralHtml}
      </div>
    `;
  } catch (error) {
    console.error("Error al cargar panel de inicio:", error);
    contenedor.innerHTML = `
      <div class="alert alert-danger border-0 shadow-sm">
        No se pudo cargar el resumen académico. Intenta recargar la página.
      </div>
    `;
  }
});
