import { getCachedUser, getAuthUser } from "../auth-state.js";

const SIDEBAR_COLLAPSED_KEY = "conservatorio_sidebar_collapsed";

function isCollapsedSaved() {
  try {
    return sessionStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
  } catch (e) {
    return false;
  }
}

function setCollapsedSaved(collapsed) {
  try {
    sessionStorage.setItem(SIDEBAR_COLLAPSED_KEY, collapsed ? "true" : "false");
  } catch (e) {
    console.error("Error al guardar estado de barra lateral:", e);
  }
}

class Sidebar extends HTMLElement {
  connectedCallback() {
    if (isCollapsedSaved()) {
      this.classList.add("collapsed");
    }

    const rutaActual = window.location.pathname;
    const isUsuarios =
      rutaActual.includes("/usuarios") ||
      rutaActual.includes("/buscar-alumno") ||
      (rutaActual.includes("/alumnos") && !rutaActual.includes("/curso-alumnos"));
    const isDocencia =
      rutaActual.includes("/cursos") || rutaActual.includes("/curso-alumnos");

    const cachedUser = getCachedUser();
    if (cachedUser) {
      this.render(cachedUser, isUsuarios, isDocencia, rutaActual);
    }

    getAuthUser().then((usuario) => {
      if (usuario) {
        const cachedRoles = (cachedUser?.roles || []).slice().sort().join(",");
        const freshRoles = (usuario.roles || []).slice().sort().join(",");
        if (!cachedUser || cachedRoles !== freshRoles) {
          this.render(usuario, isUsuarios, isDocencia, rutaActual);
        }
      }
    });

    this._handleKeydown = (e) => {
      if (e.key === "Escape") {
        if (this.classList.contains("mobile-open")) {
          this.closeMobile();
        } else if (
          this.classList.contains("collapsed") &&
          this.contains(document.activeElement)
        ) {
          document.activeElement.blur();
        }
      }
    };
    this._handleResize = () => this.syncCollapseTriggers();
    window.addEventListener("resize", this._handleResize);
    document.addEventListener("keydown", this._handleKeydown);
  }

  disconnectedCallback() {
    if (this._handleKeydown) {
      document.removeEventListener("keydown", this._handleKeydown);
    }
    if (this._handleResize) {
      window.removeEventListener("resize", this._handleResize);
    }
    if (this._backdrop) {
      this._backdrop.remove();
      this._backdrop = null;
    }
  }

  toggleMobile() {
    if (this.classList.contains("mobile-open")) {
      this.closeMobile();
    } else {
      this.openMobile();
    }
  }

  openMobile() {
    this.classList.add("mobile-open");
    if (!this._backdrop) {
      this._backdrop = document.createElement("div");
      this._backdrop.className = "sidebar-backdrop d-md-none";
      this._backdrop.addEventListener("click", () => this.closeMobile());
      document.body.appendChild(this._backdrop);
    }
    requestAnimationFrame(() => {
      this._backdrop?.classList.add("show");
    });
    const mobileBtn = document.getElementById("mobileSidebarToggle");
    if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "true");
    this.syncCollapseTriggers();
  }

  closeMobile() {
    this.classList.remove("mobile-open");
    if (this._backdrop) {
      this._backdrop.classList.remove("show");
    }
    const mobileBtn = document.getElementById("mobileSidebarToggle");
    if (mobileBtn) mobileBtn.setAttribute("aria-expanded", "false");
  }

  syncCollapseTriggers() {
    const bloquearAcordeon =
      this.classList.contains("collapsed") && window.innerWidth >= 768;

    this.querySelectorAll(".sidebar-module-trigger").forEach((trigger) => {
      if (bloquearAcordeon) {
        trigger.removeAttribute("data-bs-toggle");
      } else {
        trigger.setAttribute("data-bs-toggle", "collapse");
      }
    });
  }

  render(usuario, isUsuarios, isDocencia, rutaActual) {
    const roles = usuario?.roles || [];
    const esAdmin = roles.includes("admin");
    const esDocente = roles.includes("docente");

    const puedeVerDocencia = esAdmin || esDocente;
    const puedeVerModuloUsuarios = esAdmin;
    const isInicio = !isUsuarios && !isDocencia;
    const isCollapsed = isCollapsedSaved() || this.classList.contains("collapsed");
    this.classList.toggle("collapsed", isCollapsed);

    const esRutaCursos =
      rutaActual.includes("/cursos") || rutaActual.includes("/curso-alumnos");
    const esRutaUsuarios = rutaActual.includes("/usuarios");
    const esRutaAlumnos =
      rutaActual.includes("/alumnos") && !rutaActual.includes("/curso-alumnos");
    const esRutaBuscarAlumno = rutaActual.includes("/buscar-alumno");

    let docenciaHTML = "";
    if (puedeVerDocencia) {
      docenciaHTML = `
          <li class="sidebar-item ${isDocencia ? "is-active-module" : ""}">
            <a href="#menuDocencia" data-bs-toggle="collapse" class="sidebar-link sidebar-module-trigger d-flex align-items-center justify-content-between ${isDocencia ? "" : "collapsed"}" aria-expanded="${isDocencia ? "true" : "false"}">
              <div class="d-flex align-items-center">
                <span class="icon me-3"><i class="fa-solid fa-graduation-cap" aria-hidden="true"></i></span>
                <span class="sidebar-label">Docencia</span>
              </div>
              <span class="chevron"><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></span>
            </a>
            <div class="collapse ${isDocencia ? "show" : ""}" id="menuDocencia">
              <ul class="list-unstyled sidebar-submenu">
                <li><a href="/cursos.html" class="${esRutaCursos ? "active" : ""}"><i class="fa-solid fa-book me-2" style="font-size: 0.8rem;" aria-hidden="true"></i>Gestionar Cursos</a></li>
              </ul>
            </div>
            <div class="sidebar-flyout">
              <div class="sidebar-flyout-header">Docencia</div>
              <ul class="list-unstyled sidebar-flyout-list m-0 p-0">
                <li>
                  <a href="/cursos.html" class="${esRutaCursos ? "active" : ""}">
                    <i class="fa-solid fa-book me-2" aria-hidden="true"></i>Gestionar Cursos
                  </a>
                </li>
              </ul>
            </div>
          </li>
      `;
    }

    let usuariosHTML = "";
    if (puedeVerModuloUsuarios) {
      usuariosHTML = `
          <li class="sidebar-item ${isUsuarios ? "is-active-module" : ""}">
            <a href="#menuUsuarios" data-bs-toggle="collapse" class="sidebar-link sidebar-module-trigger d-flex align-items-center justify-content-between ${isUsuarios ? "" : "collapsed"}" aria-expanded="${isUsuarios ? "true" : "false"}">
              <div class="d-flex align-items-center">
                <span class="icon me-3"><i class="fa-solid fa-users" aria-hidden="true"></i></span>
                <span class="sidebar-label">Usuarios</span>
              </div>
              <span class="chevron"><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></span>
            </a>
            <div class="collapse ${isUsuarios ? "show" : ""}" id="menuUsuarios">
              <ul class="list-unstyled sidebar-submenu">
                <li><a href="/usuarios.html" class="${esRutaUsuarios ? "active" : ""}"><i class="fa-solid fa-user-check me-2" style="font-size: 0.8rem;" aria-hidden="true"></i>Gestionar Usuarios</a></li>
                <li><a href="/alumnos.html" class="${esRutaAlumnos ? "active" : ""}"><i class="fa-solid fa-user-graduate me-2" style="font-size: 0.8rem;" aria-hidden="true"></i>Alumnos</a></li>
                <li><a href="/buscar-alumno.html" class="${esRutaBuscarAlumno ? "active" : ""}"><i class="fa-solid fa-magnifying-glass me-2" style="font-size: 0.8rem;" aria-hidden="true"></i>Buscar Alumno</a></li>
              </ul>
            </div>
            <div class="sidebar-flyout">
              <div class="sidebar-flyout-header">Usuarios</div>
              <ul class="list-unstyled sidebar-flyout-list m-0 p-0">
                <li>
                  <a href="/usuarios.html" class="${esRutaUsuarios ? "active" : ""}">
                    <i class="fa-solid fa-user-check me-2" aria-hidden="true"></i>Gestionar Usuarios
                  </a>
                </li>
                <li>
                  <a href="/alumnos.html" class="${esRutaAlumnos ? "active" : ""}">
                    <i class="fa-solid fa-user-graduate me-2" aria-hidden="true"></i>Alumnos
                  </a>
                </li>
                <li>
                  <a href="/buscar-alumno.html" class="${esRutaBuscarAlumno ? "active" : ""}">
                    <i class="fa-solid fa-magnifying-glass me-2" aria-hidden="true"></i>Buscar Alumno
                  </a>
                </li>
              </ul>
            </div>
          </li>
      `;
    }

    this.innerHTML = `
      <aside class="app-sidebar h-100 d-flex flex-column ${isCollapsed ? "collapsed" : ""}" aria-label="Menú principal">
        <div class="d-flex d-md-none align-items-center justify-content-between px-3 py-2 border-bottom border-secondary">
          <span class="text-white fw-semibold small">Navegación</span>
          <button type="button" id="closeMobileSidebarBtn" class="btn btn-sm text-white" style="min-width: 44px; min-height: 44px;" aria-label="Cerrar menú lateral">
            <i class="fa-solid fa-xmark fs-5" aria-hidden="true"></i>
          </button>
        </div>

        <ul class="list-unstyled sidebar-nav-list p-0 m-0 flex-grow-1 overflow-auto">
          <li class="sidebar-item ${isInicio ? "is-active-module" : ""}">
            <a href="/" class="sidebar-link d-flex align-items-center ${isInicio ? "active" : ""}">
              <span class="icon me-3"><i class="fa-solid fa-house" aria-hidden="true"></i></span>
              <span class="sidebar-label">Inicio</span>
            </a>
            <div class="sidebar-flyout">
              <a href="/" class="sidebar-flyout-header text-decoration-none">Inicio</a>
            </div>
          </li>

          ${docenciaHTML}
          ${usuariosHTML}
        </ul>

        <div class="sidebar-toggler text-center position-relative mt-auto pb-4">
          <div class="line" style="position: absolute; width: 100%; height: 1px; background: #334155; top: 50%; z-index: 1;"></div>
          <div class="icon-wrapper d-inline-block position-relative" style="background: #1e293b; padding: 0 8px; z-index: 2;">
            <button type="button" id="sidebarToggleBtn" class="sidebar-toggle-btn" aria-label="Colapsar o expandir menú lateral" aria-expanded="${isCollapsed ? "false" : "true"}">
              <i id="sidebarToggleIcon" class="fa-solid ${isCollapsed ? "fa-angles-right" : "fa-angles-left"}" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </aside>
    `;

    const closeMobileBtn = this.querySelector("#closeMobileSidebarBtn");
    if (closeMobileBtn) {
      closeMobileBtn.addEventListener("click", () => this.closeMobile());
    }

    this.querySelectorAll(".sidebar-module-trigger").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        if (this.classList.contains("collapsed") && window.innerWidth >= 768) {
          e.preventDefault();
        }
      });
    });

    const toggleBtn = this.querySelector("#sidebarToggleBtn");
    const aside = this.querySelector(".app-sidebar");
    const toggleIcon = this.querySelector("#sidebarToggleIcon");

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const nextCollapsed = aside.classList.toggle("collapsed");
        this.classList.toggle("collapsed", nextCollapsed);
        setCollapsedSaved(nextCollapsed);
        this.syncCollapseTriggers();
        toggleBtn.setAttribute("aria-expanded", nextCollapsed ? "false" : "true");
        if (nextCollapsed) {
          toggleIcon.classList.remove("fa-angles-left");
          toggleIcon.classList.add("fa-angles-right");
        } else {
          toggleIcon.classList.remove("fa-angles-right");
          toggleIcon.classList.add("fa-angles-left");
        }
      });
    }

    this.syncCollapseTriggers();
  }
}

customElements.define("app-sidebar", Sidebar);
