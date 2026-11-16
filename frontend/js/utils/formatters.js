export const DATATABLES_ES = {
  url: "https://cdn.datatables.net/plug-ins/1.13.6/i18n/es-ES.json",
};

export function formatearFecha(fechaStr, valorVacio = "N/A") {
  if (!fechaStr) return valorVacio;
  const partes = String(fechaStr).split("T")[0].split("-");
  if (partes.length === 3) {
    return `${partes[2]}-${partes[1]}-${partes[0]}`;
  }
  const d = new Date(fechaStr);
  return isNaN(d.getTime()) ? fechaStr : d.toLocaleDateString("es-CL");
}

export function calcularEdad(fechaNacStr, valorVacio = "N/A") {
  if (!fechaNacStr) return valorVacio;
  const partes = String(fechaNacStr).split("T")[0].split("-");
  let anioNac;
  let mesNac;
  let diaNac;
  if (partes.length === 3) {
    anioNac = parseInt(partes[0], 10);
    mesNac = parseInt(partes[1], 10) - 1;
    diaNac = parseInt(partes[2], 10);
  } else {
    const nacimiento = new Date(fechaNacStr);
    if (isNaN(nacimiento.getTime())) return valorVacio;
    anioNac = nacimiento.getFullYear();
    mesNac = nacimiento.getMonth();
    diaNac = nacimiento.getDate();
  }
  const hoy = new Date();
  let edad = hoy.getFullYear() - anioNac;
  if (
    hoy.getMonth() < mesNac ||
    (hoy.getMonth() === mesNac && hoy.getDate() < diaNac)
  ) {
    edad--;
  }
  return edad;
}

export function formatearNombreCompleto(persona, valorVacio = "Sin nombre") {
  if (!persona) return valorVacio;
  const nombre = [
    persona.nombres,
    persona.apellido_paterno,
    persona.apellido_materno,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  return nombre || valorVacio;
}
