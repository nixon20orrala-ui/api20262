import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { conmysql } from "../bd.js";
import { JWT_SECRET, JWT_EXPIRES_IN } from "../config.js";


const validarClave = async (claveIngresada, claveGuardada) => {
  if (typeof claveGuardada !== "string") {
    return false;
  }

  if (/^\$2[aby]\$(0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/.test(claveGuardada)) {
    return bcrypt.compare(claveIngresada, claveGuardada);
  }

  return claveGuardada === claveIngresada;
};

export const login = async (req, resp) => {
  const usuario =
    typeof req.body?.usr_usuario === "string"
      ? req.body.usr_usuario.trim()
      : typeof req.body?.usuario === "string"
        ? req.body.usuario.trim()
        : "";
  const clave =
    typeof req.body?.usr_clave === "string"
      ? req.body.usr_clave
      : typeof req.body?.clave === "string"
        ? req.body.clave
        : "";

  if (!usuario || !clave) {
    return resp.status(400).json({
      message: "Debes enviar el usuario y la clave",
      campos: [
        ...(!usuario ? ["usr_usuario"] : []),
        ...(!clave ? ["usr_clave"] : []),
      ],
    });
  }

  try {
    const [usuarios] = await conmysql.query(
      `SELECT u.usr_id, u.rol_id, u.usr_usuario, u.usr_clave,
              u.usr_nombre, u.usr_telefono, u.usr_correo, u.usr_activo,
              r.rol_nombre
       FROM usuarios u
       INNER JOIN roles r ON r.rol_id = u.rol_id
       WHERE u.usr_usuario = ?
       LIMIT 1`,
      [usuario]
    );

    if (usuarios.length === 0) {
      return resp.status(401).json({ message: "Usuario o clave incorrectos" });
    }

    const usuarioEncontrado = usuarios[0];

    if (Number(usuarioEncontrado.usr_activo) !== 1) {
      return resp.status(403).json({ message: "El usuario está inactivo" });
    }

    if (!(await validarClave(clave, usuarioEncontrado.usr_clave))) {
      return resp.status(401).json({ message: "Usuario o clave incorrectos" });
    }

    const [menus] = await conmysql.query(
      `SELECT m.men_nombre AS descripcion,
              m.men_url AS url, m.men_icono AS icono,
              m.men_padre, m.men_orden,
              rm.rol_id, rm.men_id,
              rm.rme_ver, rm.rme_crear, rm.rme_editar, rm.rme_eliminar
       FROM usuarios u
       INNER JOIN roles r ON r.rol_id = u.rol_id
       INNER JOIN roles_menus rm ON rm.rol_id = r.rol_id
       INNER JOIN menus m ON m.men_id = rm.men_id
       INNER JOIN menus mp ON mp.men_id = COALESCE(m.men_padre, m.men_id)
       WHERE u.usr_id = ?
         AND u.usr_activo = 1
         AND m.men_activo = 1
         AND rm.rme_ver = 1
       ORDER BY COALESCE(m.men_padre, m.men_id) ASC,
                CASE WHEN m.men_padre IS NULL THEN 0 ELSE 1 END ASC,
                m.men_orden ASC,
                m.men_nombre ASC`,
      [usuarioEncontrado.usr_id]
    );

    const token = jwt.sign(
      {
        usr_id: usuarioEncontrado.usr_id,
        usr_usuario: usuarioEncontrado.usr_usuario,
        rol_id: usuarioEncontrado.rol_id,
        rol_nombre: usuarioEncontrado.rol_nombre,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return resp.json({
      message: "Login exitoso",
      token,
      data: {
        usuario: {
          usr_id: usuarioEncontrado.usr_id,
          usr_usuario: usuarioEncontrado.usr_usuario,
          usr_nombre: usuarioEncontrado.usr_nombre,
          usr_telefono: usuarioEncontrado.usr_telefono,
          usr_correo: usuarioEncontrado.usr_correo,
          rol: {
            rol_id: usuarioEncontrado.rol_id,
            rol_nombre: usuarioEncontrado.rol_nombre,
          },
        },
        menus,
      },
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al iniciar sesión" });
  }
};