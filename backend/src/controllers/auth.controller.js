import { loginUsuario } from "../services/auth.service.js";
import {
  handleSuccess,
  handleErrorClient,
  handleErrorServer,
} from "../handlers/responseHandlers.js";

export async function handleLogin(req, res) {
  try {
    const { rut, password } = req.body;

    if (!rut || !password) {
      return handleErrorClient(res, 400, "RUT y contraseña son requeridos.");
    }

    const { usuario, token } = await loginUsuario(rut, password);

    res.cookie("auth", token, {
      httpOnly: true,
      maxAge: 8 * 3600000, // 8 horas
      sameSite: "lax",
    });

    return handleSuccess(res, 200, "Login exitoso.", { usuario, token });
  } catch (error) {
    return handleErrorClient(res, 401, error.message);
  }
}

export async function handleLogout(req, res) {
  try {
    res.clearCookie("auth", {
      httpOnly: true,
      sameSite: "lax",
    });

    return handleSuccess(res, 200, "Sesión cerrada correctamente.");
  } catch (error) {
    return handleErrorServer(res, 500, "Error al cerrar sesión.", error.message);
  }
}

export const handleGetMe = async (req, res) => {
  try {
    if (!req.usuario) {
      return handleErrorClient(res, 401, "No autenticado.");
    }

    return res.status(200).json({
      status: "Success",
      message: "Perfil obtenido correctamente.",
      usuario: req.usuario,
      data: req.usuario,
    });
  } catch (error) {
    return handleErrorServer(res, 500, "Error interno del servidor.", error.message);
  }
};
