export function normalizarRut(rut) {
  if (rut === undefined || rut === null) return null;
  let r = String(rut).trim().toUpperCase().replace(/\./g, "").replace(/\s/g, "");
  if (!r) return null;
  if (!r.includes("-") && r.length > 1) {
    r = `${r.slice(0, -1)}-${r.slice(-1)}`;
  }
  return r.length <= 12 ? r : r.slice(0, 12);
}

export function validateRut(value, helpers) {
  if (!value) return value;
  if (typeof value !== "string") return helpers.message("RUT inválido.");

  const clean = value.replace(/\./g, "").replace(/-/g, "").toUpperCase().trim();
  if (!clean) return null;

  if (!/^\d+([0-9K])$/.test(clean)) {
    return helpers.message("Formato de RUT inválido.");
  }

  const dv = clean.slice(-1);
  const num = clean.slice(0, -1);

  let sum = 0;
  let factor = 2;
  for (let i = num.length - 1; i >= 0; i--) {
    sum += parseInt(num[i], 10) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const res = 11 - (sum % 11);
  const dvExpected = res === 11 ? "0" : res === 10 ? "K" : String(res);

  if (dv !== dvExpected) {
    return helpers.message("RUT inválido (dígito verificador incorrecto).");
  }

  return normalizarRut(value);
}
