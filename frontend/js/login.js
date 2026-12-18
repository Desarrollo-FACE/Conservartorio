import "./utils/theme.js";
import "../css/style.css";
import { setCachedUser } from "./auth-state.js";

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const checkSession = await fetch("/api/auth/me");
    if (checkSession.ok) {
      const data = await checkSession.json();
      if (data?.usuario) setCachedUser(data.usuario);
      window.location.href = "/";
      return;
    }
  } catch (error) {
    console.error("Error comprobando sesión previa:", error);
  }

  const formLogin = document.getElementById("formLogin");
  const loginAlert = document.getElementById("loginAlert");
  const btnLogin = document.getElementById("btnLogin");

  formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();

    loginAlert.classList.add("d-none");
    btnLogin.disabled = true;
    btnLogin.textContent = "Verificando...";

    const rut = document.getElementById("rut").value.trim();
    const password = document.getElementById("password").value;

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rut, password }),
      });

      if (response.ok) {
        const json = await response.json();
        const usuario = json?.data?.usuario || json?.usuario;
        if (usuario) {
          setCachedUser(usuario);
        }
        window.location.href = "/";
      } else {
        const errorData = await response.json();
        mostrarError(errorData.message || "Usuario o contraseña incorrectos.");
      }
    } catch (error) {
      console.error("Error de conexión:", error);
      mostrarError("Error al conectar con el servidor. Intenta nuevamente.");
    } finally {
      btnLogin.disabled = false;
      btnLogin.textContent = "Ingresar al Sistema";
    }
  });

  function mostrarError(mensaje) {
    loginAlert.textContent = mensaje;
    loginAlert.classList.remove("d-none");
  }
});
