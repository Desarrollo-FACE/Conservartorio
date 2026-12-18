const THEME_STORAGE_KEY = "conservatorio_theme";

export function getTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch (e) {
    return "light";
  }
}

export function applyTheme(theme) {
  const modo = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-bs-theme", modo);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, modo);
  } catch (e) {
    console.error("Error al guardar preferencia de tema:", e);
  }
  return modo;
}

export function toggleTheme() {
  const siguiente = getTheme() === "dark" ? "light" : "dark";
  return applyTheme(siguiente);
}

applyTheme(getTheme());
