import * as bootstrap from "bootstrap";
import "../css/style.css";
import "./components/Navbar.js";
import "./components/Sidebar.js";
import { getAuthUser } from "./auth-state.js";
import {
  notificarExito,
  notificarError,
} from "./utils/toast.js";
import { DATATABLES_ES, formatearFecha } from "./utils/formatters.js";

import jQuery from "jquery";
import DataTable from "datatables.net-bs5";

window.$ = window.jQuery = jQuery;

let tablaUsuarios;
let modalUsuario;
let modoEdicion = false;
let usuarioIdActual = null;
let todosLosRoles = [
  { id: "admin", nombre: "Admin" },
  { id: "docente", nombre: "Docente" },
  { id: "alumno", nombre: "Alumno" },
  { id: "apoderado", nombre: "Apoderado" },
];

document.addEventListener("DOMContentLoaded", async () => {
  const usuario = await getAuthUser();
  const usuarioRoles = usuario?.roles || [];

  if (!usuarioRoles.includes("admin")) {
    window.location.href = "/";
    return;
  }

  const container = document.getElementById("rolesContainer");
  const contenedorEspecialidad = document.getElementById("contenedorEspecialidadDocente");
  const inputEspecialidad = document.getElementById("especialidad");

  function actualizarVisibilidadEspecialidad() {
    const cbDocente = document.getElementById("rol_docente");
    if (!contenedorEspecialidad) return;
    if (cbDocente && cbDocente.checked) {
      contenedorEspecialidad.classList.remove("d-none");
      if (inputEspecialidad) inputEspecialidad.required = true;
    } else {
      contenedorEspecialidad.classList.add("d-none");
      if (inputEspecialidad) inputEspecialidad.required = false;
    }
  }

  if (container) {
    container.innerHTML = "";
    todosLosRoles.forEach((rol) => {
      container.innerHTML += `
        <div class="form-check form-switch mb-2">
          <input class="form-check-input rol-checkbox" type="checkbox" value="${rol.id}" id="rol_${rol.id}">
          <label class="form-check-label" for="rol_${rol.id}">${rol.nombre}</label>
        </div>
      `;
    });
    container.addEventListener("change", (e) => {
      if (e.target.id === "rol_docente") {
        actualizarVisibilidadEspecialidad();
      }
    });
  }

  modalUsuario = new bootstrap.Modal(document.getElementById("modalUsuario"));
  const formUsuario = document.getElementById("formUsuario");
  const checkCrearCuenta = document.getElementById("checkCrearCuenta");
  const camposCuentaUsuario = document.getElementById("camposCuentaUsuario");

  if (checkCrearCuenta && camposCuentaUsuario) {
    checkCrearCuenta.addEventListener("change", (e) => {
      if (e.target.checked) {
        camposCuentaUsuario.classList.remove("d-none");
        document.getElementById("password").focus();
      } else {
        camposCuentaUsuario.classList.add("d-none");
        document.getElementById("password").value = "";
      }
    });
  }
  tablaUsuarios = new DataTable("#tablaUsuarios", {
    language: DATATABLES_ES,
    ajax: {
      url: "/api/usuarios",
      dataSrc: "data",
    },
    columns: [
      { data: "rut", defaultContent: "N/A" },
      { data: "nombres" },
      { data: "apellido_paterno", defaultContent: "N/A" },
      { data: "apellido_materno", defaultContent: "N/A" },
      { data: "email", defaultContent: "N/A" },
      { data: "telefono", defaultContent: "N/A" },
      { data: "direccion", defaultContent: "N/A" },
      {
        data: "fecha_nacimiento",
        render: (data) => formatearFecha(data),
        defaultContent: "N/A",
      },
      { data: "nacionalidad", defaultContent: "N/A" },
      {
        data: "activo",
        render: (activo, type, row) => {
          if (!row.tiene_cuenta) {
            return '<span class="badge bg-secondary">Sin Cuenta</span>';
          }
          return activo !== false
            ? '<span class="badge bg-success">Activa</span>'
            : '<span class="badge bg-danger">Desactivada</span>';
        },
      },
      {
        data: "roles",
        render: (roles, type, row) => {
          if (!roles || roles.length === 0)
            return '<span class="badge bg-secondary">Sin Rol</span>';

          return roles
            .map((r) => {
              const rolName = typeof r === "string" ? r : r.nombre;
              let badgeColor = "secondary";
              const lower = (rolName || "").toLowerCase();

              if (lower === "admin") badgeColor = "danger";
              else if (lower === "docente" || lower === "profesor") badgeColor = "warning text-dark";
              else if (lower === "alumno") badgeColor = "primary";
              else if (lower === "apoderado") badgeColor = "success";

              const espTexto =
                (lower === "docente" || lower === "profesor") && row.especialidad
                  ? ` (${row.especialidad})`
                  : "";

              return `<span class="badge bg-${badgeColor} me-1 text-capitalize">${rolName}${espTexto}</span>`;
            })
            .join("");
        },
      },

      {
        data: null,
        className: "text-center",
        orderable: false,
        render: (data, type, row) => {
          const rowData = encodeURIComponent(JSON.stringify(row));

          const esAdminPrincipal = row.email === "admin@admin.com";
          const btnEliminar = esAdminPrincipal
            ? `<button class="btn btn-sm btn-outline-secondary" disabled title="No se puede eliminar al admin principal"><i class="fa-solid fa-ban me-1"></i>Eliminar</button>`
            : `<button class="btn btn-sm btn-outline-danger btn-eliminar" data-id="${row.id}"><i class="fa-solid fa-trash me-1"></i>Eliminar</button>`;

          return `
            <div class="d-inline-flex gap-2">
              <button class="btn btn-sm btn-outline-primary btn-editar" data-row="${rowData}"><i class="fa-solid fa-pen-to-square me-1"></i>Editar</button>
              ${btnEliminar}
            </div>
          `;
        },
      },
    ],
  });

  document.getElementById("btnNuevoUsuario").addEventListener("click", () => {
    modoEdicion = false;
    usuarioIdActual = null;
    formUsuario.reset();
    document.getElementById("modalTitulo").textContent = "Registrar Usuario";

    // Indicador de cuenta
    const badgeCuenta = document.getElementById("badgeTieneCuenta");
    if (badgeCuenta) {
      badgeCuenta.className = "badge bg-info text-dark";
      badgeCuenta.textContent = "Nueva Persona";
    }

    const contenedorCrear = document.getElementById("contenedorCrearCuenta");
    if (contenedorCrear) contenedorCrear.classList.remove("d-none");

    const checkCrear = document.getElementById("checkCrearCuenta");
    if (checkCrear) checkCrear.checked = true;

    if (camposCuentaUsuario) camposCuentaUsuario.classList.remove("d-none");

    document.getElementById("labelPassword").textContent = "Contraseña";
    const inputPassword = document.getElementById("password");
    inputPassword.value = "";
    inputPassword.placeholder = "Mínimo 6 caracteres";
    document.getElementById("helpPassword").textContent = "Mínimo 6 caracteres si tendrá cuenta de acceso.";

    document.getElementById("activo").value = "true";

    document.querySelectorAll(".rol-checkbox").forEach((cb) => {
      cb.checked = false;
      const rolObj = todosLosRoles.find((r) => r.id === cb.value);
      if (rolObj && rolObj.id === "admin") {
        cb.disabled = true;
      } else {
        cb.disabled = false;
      }
    });
    if (inputEspecialidad) inputEspecialidad.value = "";
    actualizarVisibilidadEspecialidad();
  });

  formUsuario.addEventListener("submit", async (e) => {
    e.preventDefault();

    const passwordInput = document.getElementById("password").value.trim();

    const rolesSeleccionados = Array.from(
      document.querySelectorAll(".rol-checkbox:checked"),
    ).map((cb) => cb.value);

    const apPatVal = document.getElementById("apellido_paterno").value.trim();
    const apMatVal = document.getElementById("apellido_materno").value.trim();
    const telVal = document.getElementById("telefono").value.trim();
    const dirVal = document.getElementById("direccion").value.trim();
    const fechaNacVal = document.getElementById("fecha_nacimiento").value;
    const nacVal = document.getElementById("nacionalidad").value.trim();
    const activoVal = document.getElementById("activo").value === "true";
    const especialidadVal = inputEspecialidad ? inputEspecialidad.value.trim() : "";

    const badgeCuenta = document.getElementById("badgeTieneCuenta");
    const tieneCuentaPrevia = badgeCuenta && badgeCuenta.classList.contains("bg-success");
    const checkCrear = document.getElementById("checkCrearCuenta")?.checked;

    const usuarioData = {
      rut: document.getElementById("rut").value.trim(),
      nombres: document.getElementById("nombres").value.trim(),
      apellido_paterno: apPatVal,
      apellido_materno: apMatVal,
      email: document.getElementById("email").value.trim(),
      telefono: telVal || null,
      direccion: dirVal || null,
      fecha_nacimiento: fechaNacVal || null,
      nacionalidad: nacVal || null,
      roles: rolesSeleccionados,
    };

    if (rolesSeleccionados.includes("docente")) {
      usuarioData.especialidad = especialidadVal;
    }

    if (!modoEdicion) {
      // Creando nueva persona
      if (checkCrear) {
        usuarioData.activo = activoVal;
        if (passwordInput !== "") {
          usuarioData.password = passwordInput;
        }
      }
    } else {
      // Editando persona existente
      if (tieneCuentaPrevia) {
        usuarioData.activo = activoVal;
        if (passwordInput !== "") {
          usuarioData.password = passwordInput;
        }
      } else if (checkCrear) {
        usuarioData.crear_cuenta = true;
        usuarioData.activo = activoVal;
        if (passwordInput !== "") {
          usuarioData.password = passwordInput;
        }
      }
    }

    const url = modoEdicion
      ? `/api/usuarios/${usuarioIdActual}`
      : "/api/usuarios";
    const method = modoEdicion ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(usuarioData),
      });

      if (response.ok) {
        modalUsuario.hide();
        notificarExito(modoEdicion ? "Usuario actualizado correctamente." : "Usuario registrado exitosamente.");
        tablaUsuarios.ajax.reload(null, false);
      } else {
        const error = await response.json();
        notificarError(error, "Error de validación");
      }
    } catch (error) {
      console.error("Error en la petición:", error);
      notificarError("Error de conexión con el servidor.");
    }
  });

  document
    .querySelector("#tablaUsuarios tbody")
    .addEventListener("click", async (e) => {
      const btnEditar = e.target.closest(".btn-editar");
      if (btnEditar) {
        modoEdicion = true;
        document.getElementById("modalTitulo").textContent = "Editar Usuario";

        const rowData = JSON.parse(
          decodeURIComponent(btnEditar.getAttribute("data-row")),
        );
        usuarioIdActual = rowData.id;

        document.getElementById("rut").value = rowData.rut || "";
        document.getElementById("nombres").value = rowData.nombres || "";
        document.getElementById("apellido_paterno").value = rowData.apellido_paterno || "";
        document.getElementById("apellido_materno").value = rowData.apellido_materno || "";
        document.getElementById("email").value = rowData.email || "";
        document.getElementById("telefono").value = rowData.telefono || "";
        document.getElementById("direccion").value = rowData.direccion || "";
        document.getElementById("nacionalidad").value = rowData.nacionalidad || "";

        if (rowData.fecha_nacimiento) {
          const f = rowData.fecha_nacimiento.split("T")[0];
          document.getElementById("fecha_nacimiento").value = f;
        } else {
          document.getElementById("fecha_nacimiento").value = "";
        }

        const badgeCuenta = document.getElementById("badgeTieneCuenta");
        const contenedorCrear = document.getElementById("contenedorCrearCuenta");
        const checkCrear = document.getElementById("checkCrearCuenta");
        const labelPassword = document.getElementById("labelPassword");
        const helpPassword = document.getElementById("helpPassword");
        const inputPassword = document.getElementById("password");

        inputPassword.value = "";

        if (rowData.tiene_cuenta) {
          if (badgeCuenta) {
            badgeCuenta.className = "badge bg-success";
            badgeCuenta.innerHTML = '<i class="fa-solid fa-check me-1"></i>Tiene Cuenta';
          }
          if (contenedorCrear) contenedorCrear.classList.add("d-none");
          if (camposCuentaUsuario) camposCuentaUsuario.classList.remove("d-none");

          labelPassword.textContent = "Cambiar Contraseña";
          inputPassword.placeholder = "Dejar en blanco para mantener la actual";
          helpPassword.textContent = "Dejar en blanco si no deseas cambiar la contraseña actual.";

          document.getElementById("activo").value = rowData.activo !== false ? "true" : "false";
        } else {
          // Persona sin cuenta: NO mostrar estado de cuenta, mostrar opción para crear cuenta
          if (badgeCuenta) {
            badgeCuenta.className = "badge bg-secondary";
            badgeCuenta.innerHTML = '<i class="fa-solid fa-user-slash me-1"></i>Sin Cuenta';
          }
          if (contenedorCrear) contenedorCrear.classList.remove("d-none");
          if (checkCrear) checkCrear.checked = false;

          // Ocultar campos de cuenta inicialmente
          if (camposCuentaUsuario) camposCuentaUsuario.classList.add("d-none");

          labelPassword.textContent = "Asignar Contraseña";
          inputPassword.placeholder = "Mínimo 6 caracteres";
          helpPassword.textContent = "Mínimo 6 caracteres para crear la nueva cuenta.";

          document.getElementById("activo").value = "true";
        }

        document.querySelectorAll(".rol-checkbox").forEach((cb) => {
          cb.checked = false;
          cb.disabled = false;

          const rolObj = todosLosRoles.find((r) => r.id === cb.value);
          if (rolObj && rolObj.nombre === "Admin") {
            const esAdminPrincipal = rowData.email === "admin@admin.com";
            if (esAdminPrincipal) {
              cb.checked = true;
              cb.disabled = true;
            } else {
              cb.disabled = true;
            }
          }
        });

        if (rowData.roles && Array.isArray(rowData.roles)) {
          rowData.roles.forEach((rol) => {
            const rolKey = (typeof rol === "string" ? rol : rol.nombre || rol.id || "").toLowerCase();
            const cb = document.getElementById(`rol_${rolKey}`);
            if (cb) cb.checked = true;
          });
        }

        if (inputEspecialidad) {
          inputEspecialidad.value = rowData.especialidad || "";
        }
        actualizarVisibilidadEspecialidad();

        modalUsuario.show();
      }

      const btnEliminar = e.target.closest(".btn-eliminar");
      if (btnEliminar) {
        const id = btnEliminar.getAttribute("data-id");

        if (
          confirm(
            `¿Estás seguro de que deseas eliminar al usuario con ID ${id}?`,
          )
        ) {
          try {
            const response = await fetch(`/api/usuarios/${id}`, {
              method: "DELETE",
            });

            if (response.ok) {
              notificarExito("Usuario eliminado correctamente.");
              tablaUsuarios.ajax.reload(null, false);
            } else {
              const error = await response.json();
              notificarError(error, "Error al eliminar usuario");
            }
          } catch (error) {
            console.error("Error en la petición:", error);
            notificarError("Error de conexión al eliminar usuario.");
          }
        }
      }
    });
});
