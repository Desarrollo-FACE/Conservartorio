const AUTH_CACHE_KEY = "conservatorio_auth_user";

let inFlightAuthPromise = null;

export function getCachedUser() {
  try {
    const cached = sessionStorage.getItem(AUTH_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch (e) {
    return null;
  }
}

export function setCachedUser(user) {
  try {
    if (user) {
      sessionStorage.setItem(AUTH_CACHE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(AUTH_CACHE_KEY);
    }
  } catch (e) {
    console.error("Error al guardar cache de usuario:", e);
  }
}

export function clearAuthCache() {
  try {
    sessionStorage.removeItem(AUTH_CACHE_KEY);
  } catch (e) {
    console.error("Error al limpiar cache de autenticacion:", e);
  }
}

// Deduplica peticiones concurrentes a /api/auth/me cuando Navbar, Sidebar y la vista cargan al mismo tiempo
export async function getAuthUser(forceRefresh = false) {
  if (inFlightAuthPromise && !forceRefresh) {
    return inFlightAuthPromise;
  }

  inFlightAuthPromise = (async () => {
    try {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const data = await response.json();
        const usuario = data.usuario || null;
        setCachedUser(usuario);
        return usuario;
      } else {
        clearAuthCache();
        return null;
      }
    } catch (error) {
      console.error("Error al consultar sesión:", error);
      return getCachedUser();
    } finally {
      inFlightAuthPromise = null;
    }
  })();

  return inFlightAuthPromise;
}
