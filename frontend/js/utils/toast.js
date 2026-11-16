/**
 * Sistema de notificaciones flotantes (Toasts) para el Conservatorio
 */

let container = null;

function asegurarContenedor() {
  if (!container || !document.body.contains(container)) {
    container = document.querySelector(".toast-notification-container");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-notification-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
  }
  return container;
}

/**
 * Muestra una notificación flotante.
 * @param {string|object} contenido - Mensaje de texto o un objeto con { message, details, ... }
 * @param {'success'|'error'|'warning'|'info'} tipo - Tipo de notificación
 * @param {string|null} titulo - Título personalizado (opcional)
 * @param {number} duracion - Tiempo en ms antes de desaparecer
 */
export function mostrarNotificacion(contenido, tipo = "info", titulo = null, duracion = 4500) {
  const cont = asegurarContenedor();

  let textoMensaje = "";
  let detallesList = [];

  if (typeof contenido === "string") {
    textoMensaje = contenido;
  } else if (contenido && typeof contenido === "object") {
    textoMensaje = contenido.message || contenido.error || "Operación procesada.";
    if (Array.isArray(contenido.details)) {
      detallesList = contenido.details.map((d) =>
        typeof d === "string" ? d : d.message || d.msg || JSON.stringify(d),
      );
    }
  }

  // Título e icono por defecto según el tipo
  let iconoClass = "fa-circle-info";
  let defaultTitulo = "Información";

  if (tipo === "success") {
    iconoClass = "fa-circle-check";
    defaultTitulo = "¡Operación exitosa!";
  } else if (tipo === "error") {
    iconoClass = "fa-circle-xmark";
    defaultTitulo = "Error al procesar";
  } else if (tipo === "warning") {
    iconoClass = "fa-triangle-exclamation";
    defaultTitulo = "Atención";
  }

  const tituloFinal = titulo || defaultTitulo;

  // Crear elemento Toast
  const toast = document.createElement("div");
  toast.className = `toast-notification toast-notification-${tipo}`;
  toast.setAttribute("role", "alert");

  let detallesHtml = "";
  if (detallesList.length > 0) {
    detallesHtml = `
      <ul class="toast-details-list">
        ${detallesList.map((d) => `<li>${d}</li>`).join("")}
      </ul>
    `;
  }

  toast.innerHTML = `
    <div class="toast-icon">
      <i class="fa-solid ${iconoClass}"></i>
    </div>
    <div class="toast-content">
      <div class="toast-title">${tituloFinal}</div>
      <p class="toast-message">${textoMensaje}</p>
      ${detallesHtml}
    </div>
    <button type="button" class="toast-close-btn" aria-label="Cerrar">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  cont.appendChild(toast);

  // Trigger animación de entrada
  requestAnimationFrame(() => {
    toast.classList.add("show");
  });

  let timeoutId = null;

  const cerrarToast = () => {
    if (timeoutId) clearTimeout(timeoutId);
    toast.classList.remove("show");
    toast.classList.add("hide");
    toast.addEventListener(
      "transitionend",
      () => {
        toast.remove();
      },
      { once: true },
    );
  };

  toast.querySelector(".toast-close-btn").addEventListener("click", cerrarToast);

  if (duracion > 0) {
    timeoutId = setTimeout(cerrarToast, duracion);
  }

  return toast;
}

export function notificarExito(mensaje, titulo = "¡Operación exitosa!", duracion = 4500) {
  return mostrarNotificacion(mensaje, "success", titulo, duracion);
}

export function notificarError(mensaje, titulo = "Error al procesar", duracion = 6000) {
  return mostrarNotificacion(mensaje, "error", titulo, duracion);
}

export function notificarAdvertencia(mensaje, titulo = "Atención", duracion = 5000) {
  return mostrarNotificacion(mensaje, "warning", titulo, duracion);
}

export const notificarWarning = notificarAdvertencia;

export function notificarInfo(mensaje, titulo = "Información", duracion = 4500) {
  return mostrarNotificacion(mensaje, "info", titulo, duracion);
}

// Exponer globalmente en window para máxima facilidad de uso
if (typeof window !== "undefined") {
  window.mostrarNotificacion = mostrarNotificacion;
  window.notificarExito = notificarExito;
  window.notificarError = notificarError;
  window.notificarAdvertencia = notificarAdvertencia;
  window.notificarInfo = notificarInfo;
}

