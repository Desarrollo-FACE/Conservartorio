import { getCachedUser, getAuthUser, clearAuthCache } from "../auth-state.js";
import { Dropdown } from "bootstrap";
import { getTheme, toggleTheme } from "../utils/theme.js";
import "../utils/toast.js";

class Navbar extends HTMLElement {
  connectedCallback() {
    const cachedUser = getCachedUser();

    if (cachedUser) {
      this.render(cachedUser);
    }

    getAuthUser().then((usuario) => {
      if (!usuario) {
        window.location.href = "/login.html";
        return;
      }
      if (!cachedUser || cachedUser.nombres !== usuario.nombres) {
        this.render(usuario);
      }
    });
  }

  render(usuario) {
    const primerNombre =
      usuario && usuario.nombres
        ? usuario.nombres.split(" ")[0].toUpperCase()
        : "USUARIO";

    const nombreCompleto = usuario
      ? `${usuario.nombres || ""} ${usuario.apellido_paterno || ""}`.trim() || "Usuario"
      : "Usuario";

    const roles = usuario?.roles || [];
    let rolPrincipal = "Usuario";
    let badgeRolClass = "bg-secondary";
    if (roles.includes("admin")) {
      rolPrincipal = "Administrador";
      badgeRolClass = "bg-primary";
    } else if (roles.includes("docente")) {
      rolPrincipal = "Docente";
      badgeRolClass = "bg-info text-dark";
    } else if (roles.includes("alumno")) {
      rolPrincipal = "Alumno";
      badgeRolClass = "bg-success";
    }

    const esOscuro = getTheme() === "dark";

    const menuUsuario = usuario
      ? `
        <li class="nav-item dropdown list-unstyled">
            <a class="nav-user-pill dropdown-toggle d-flex align-items-center text-white text-decoration-none" 
               href="#" id="perfilDropdown" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                <div class="nav-user-avatar me-2 d-flex justify-content-center align-items-center">
                    <i class="fa-solid fa-user" aria-hidden="true"></i>
                </div>
                <div class="d-none d-sm-flex flex-column text-start me-2 lh-sm">
                    <span class="nav-user-greeting">Bienvenid@</span>
                    <span class="nav-user-name">${primerNombre}</span>
                </div>
            </a>
            <ul class="dropdown-menu dropdown-menu-end nav-user-dropdown mt-2 p-2 shadow border-0" aria-labelledby="perfilDropdown">
                <li class="px-3 py-2 border-bottom mb-1">
                    <div class="fw-bold text-dark small">${nombreCompleto}</div>
                    <span class="badge ${badgeRolClass} mt-1">${rolPrincipal}</span>
                </li>
                <li class="mb-1 pb-1 border-bottom">
                    <button type="button" id="btnToggleTheme" class="dropdown-item nav-theme-item d-flex align-items-center" aria-pressed="${esOscuro ? "true" : "false"}">
                        <i id="themeToggleIcon" class="fa-solid ${esOscuro ? "fa-sun text-warning" : "fa-moon"} me-2" aria-hidden="true"></i>
                        <span id="themeToggleText">${esOscuro ? "Tema Claro" : "Tema Oscuro"}</span>
                    </button>
                </li>
                <li>
                    <button type="button" id="btnLogout" class="dropdown-item d-flex align-items-center text-danger">
                        <i class="fa-solid fa-power-off me-2" aria-hidden="true"></i> Cerrar Sesión
                    </button>
                </li>
            </ul>
        </li>
    `
      : `
        <li class="nav-item list-unstyled">
            <a href="/login.html" class="btn btn-primary btn-sm rounded-pill px-4 fw-semibold shadow-sm">Iniciar Sesión</a>
        </li>
    `;

    this.innerHTML = `
        <header class="main-header w-100">
            <nav class="navbar navbar-expand-lg navbar-dark py-1" aria-label="Barra superior institucional">
                <div class="container-fluid px-3 px-md-4">
                    <div class="d-flex align-items-center">
                        <button type="button" id="mobileSidebarToggle" class="mobile-menu-btn d-md-none me-2" aria-label="Abrir menú de navegación" aria-expanded="false">
                            <i class="fa-solid fa-bars fs-5" aria-hidden="true"></i>
                        </button>
                        <a class="navbar-brand d-flex align-items-center py-0 me-0" href="/">
                            <img src="/logo-ubb.png" alt="Logo Universidad del Bío-Bío" class="main-header-logo me-2">
                            <div class="border-start border-2 border-white ps-2 ps-md-3 ms-1 ms-md-2 py-1">
                                <span class="m-0 text-white main-header-title d-block">Conservatorio de Música</span>
                            </div>
                        </a>
                    </div>
                    <div class="d-flex ms-auto align-items-center">
                        ${menuUsuario}
                    </div>
                </div>
            </nav>
        </header>
    `;

    const perfilDropdown = this.querySelector("#perfilDropdown");
    if (perfilDropdown) {
      new Dropdown(perfilDropdown);
    }

    const btnToggleTheme = this.querySelector("#btnToggleTheme");
    if (btnToggleTheme) {
      btnToggleTheme.addEventListener("click", (e) => {
        e.stopPropagation();
        const nuevoTema = toggleTheme();
        const activoOscuro = nuevoTema === "dark";
        btnToggleTheme.setAttribute("aria-pressed", activoOscuro ? "true" : "false");

        const iconEl = this.querySelector("#themeToggleIcon");
        const textEl = this.querySelector("#themeToggleText");
        if (iconEl) {
          iconEl.className = activoOscuro
            ? "fa-solid fa-sun text-warning me-2"
            : "fa-solid fa-moon me-2";
        }
        if (textEl) {
          textEl.textContent = activoOscuro ? "Tema Claro" : "Tema Oscuro";
        }
      });
    }

    const mobileBtn = this.querySelector("#mobileSidebarToggle");
    if (mobileBtn) {
      mobileBtn.addEventListener("click", () => {
        const sidebarEl = document.querySelector("app-sidebar");
        if (sidebarEl && typeof sidebarEl.toggleMobile === "function") {
          sidebarEl.toggleMobile();
        }
      });
    }

    const btnLogout = this.querySelector("#btnLogout");
    if (btnLogout) {
      btnLogout.addEventListener("click", async () => {
        try {
          await fetch("/api/auth/logout", { method: "POST" });
        } catch (error) {
          console.error("Error al cerrar sesión:", error);
        } finally {
          clearAuthCache();
          window.location.href = "/login.html";
        }
      });
    }
  }
}

customElements.define("app-navbar", Navbar);
