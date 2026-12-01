import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config.js";

export const verificarToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (typeof authHeader !== "string") {
    return res.status(401).json({
      message: "Acceso denegado: token no proporcionado",
    });
  }

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({
      message: "Acceso denegado: formato Bearer inválido",
    });
  }

  try {
    req.usuario = jwt.verify(match[1].trim(), JWT_SECRET);
    return next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        message: "El token expiró; inicia sesión nuevamente",
      });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: "Token inválido",
        detalle: error.message,
      });
    }

    throw error;
  }
};
