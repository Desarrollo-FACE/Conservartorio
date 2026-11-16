import { procesarCargaDatos } from "../services/cargaDatos.service.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleCargaDatos(req, res) {
  try {
    if (!req.file) {
      return handleErrorClient(
        res,
        400,
        "No se ha subido ningún archivo. Asegúrese de seleccionar un archivo Excel (.xlsx o .xls).",
      );
    }

    const resultado = await procesarCargaDatos(req.file.buffer);

    return handleSuccess(
      res,
      200,
      `Carga de datos completada: ${resultado.alumnosProcesados} alumnos procesados.`,
      resultado,
    );
  } catch (error) {
    console.error("Error en carga de datos:", error);
    return handleErrorServer(
      res,
      500,
      error.message || "Error al procesar el archivo Excel.",
      error.message,
    );
  }
}
