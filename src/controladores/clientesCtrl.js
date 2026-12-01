import { conmysql } from "../bd.js";

// listar los clientes "SELECT * FROM clientes"

export const getClientes = async (req, resp) => {
  try {
    const [result] = await conmysql.query("SELECT * FROM clientes");

    return resp.json({
      total: result.length,
      data: result,
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al obtener los clientes" });
  }
};

// buscar por id
export const getClientesXID = async (req, resp) => {
  try {
    const [result] = await conmysql.query("SELECT * FROM clientes WHERE cli_id = ?", [req.params.id]);

    if (result.length === 0) {
      return resp.status(404).json({ message: "Cliente no encontrado" });
    }

    return resp.json({
      total: result.length,
      data: result,
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al obtener los clientes" });
  }
};

//INSERTAR CLIENTES
export const postCliente = async (req, resp) => {
  const {
    cli_identificacion,
    cli_nombre,
    cli_telefono,
    cli_correo,
    cli_direccion,
    cli_pais,
    cli_ciudad,
  } = req.body ?? {};

  const cliente = {
    cli_identificacion,
    cli_nombre,
    cli_telefono,
    cli_correo,
    cli_direccion,
    cli_pais,
    cli_ciudad,
  };
  const camposFaltantes = Object.entries(cliente)
    .filter(([, valor]) => typeof valor !== "string" || !valor.trim())
    .map(([campo]) => campo);

  if (camposFaltantes.length > 0) {
    return resp.status(400).json({
      message: "Faltan campos obligatorios o están vacíos",
      campos: camposFaltantes,
    });
  }

  try {
    const [result] = await conmysql.query(
      `INSERT INTO clientes
        (cli_identificacion, cli_nombre, cli_telefono, cli_correo, cli_direccion, cli_pais, cli_ciudad,cli_fecha_creacion)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
       [cli_identificacion,cli_nombre,cli_telefono,cli_correo,cli_direccion,cli_pais,cli_ciudad]
    );

    return resp.status(201).json({
      message: "Cliente creado correctamente",
      data: {
        cli_id: result.insertId,
        ...cliente,
      },
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al crear el cliente" });
  }
};

// MODIFICAR CLIENTES CON PUT
export const putCliente = async (req, resp) => {
  const { id } = req.params;
  const {
    cli_identificacion,
    cli_nombre,
    cli_telefono,
    cli_correo,
    cli_direccion,
    cli_pais,
    cli_ciudad,
  } = req.body ?? {};

  if (!/^\d+$/.test(id)) {
    return resp.status(400).json({ message: "El ID del cliente debe ser numérico" });
  }

  const cliente = {
    cli_identificacion,
    cli_nombre,
    cli_telefono,
    cli_correo,
    cli_direccion,
    cli_pais,
    cli_ciudad,
  };
  const camposFaltantes = Object.entries(cliente)
    .filter(([, valor]) => typeof valor !== "string" || !valor.trim())
    .map(([campo]) => campo);

  if (camposFaltantes.length > 0) {
    return resp.status(400).json({
      message: "Faltan campos obligatorios o están vacíos",
      campos: camposFaltantes,
    });
  }

  try {
    const [result] = await conmysql.query(
      `UPDATE clientes
       SET cli_identificacion = ?, cli_nombre = ?, cli_telefono = ?, cli_correo = ?,
           cli_direccion = ?, cli_pais = ?, cli_ciudad = ?
       WHERE cli_id = ?`,
      [...Object.values(cliente), id]
    );

    if (result.affectedRows === 0) {
      const [existing] = await conmysql.query(
        "SELECT cli_id FROM clientes WHERE cli_id = ?",
        [id]
      );

      if (existing.length === 0) {
        return resp.status(404).json({ message: "Cliente no encontrado" });
      }
    }

    return resp.json({
      message: "Cliente actualizado correctamente",
      data: { cli_id: Number(id), ...cliente },
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al actualizar el cliente" });
  }
};

// MODIFICAR CLIENTES CON PATCH
export const patchCliente = async (req, resp) => {
  const { id } = req.params;
  const camposPermitidos = [
    "cli_identificacion",
    "cli_nombre",
    "cli_telefono",
    "cli_correo",
    "cli_direccion",
    "cli_pais",
    "cli_ciudad",
  ];

  if (!/^\d+$/.test(id)) {
    return resp.status(400).json({ message: "El ID del cliente debe ser numérico" });
  }

  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return resp.status(400).json({ message: "El cuerpo de la solicitud debe ser un objeto JSON" });
  }

  const camposDesconocidos = Object.keys(req.body).filter(
    (campo) => !camposPermitidos.includes(campo)
  );
  if (camposDesconocidos.length > 0) {
    return resp.status(400).json({
      message: "La solicitud contiene campos no permitidos",
      campos: camposDesconocidos,
    });
  }

  const actualizacion = Object.entries(req.body);
  if (actualizacion.length === 0) {
    return resp.status(400).json({ message: "Debes enviar al menos un campo para actualizar" });
  }

  const camposInvalidos = actualizacion
    .filter(([, valor]) => typeof valor !== "string" || !valor.trim())
    .map(([campo]) => campo);
  if (camposInvalidos.length > 0) {
    return resp.status(400).json({
      message: "Los campos deben contener texto y no pueden estar vacíos",
      campos: camposInvalidos,
    });
  }

  try {
    const asignaciones = actualizacion.map(([campo]) => `${campo} = ?`).join(", ");
    const valores = actualizacion.map(([, valor]) => valor.trim());
    const [result] = await conmysql.query(
      `UPDATE clientes SET ${asignaciones} WHERE cli_id = ?`,
      [...valores, id]
    );

    if (result.affectedRows === 0) {
      const [existing] = await conmysql.query(
        "SELECT cli_id FROM clientes WHERE cli_id = ?",
        [id]
      );

      if (existing.length === 0) {
        return resp.status(404).json({ message: "Cliente no encontrado" });
      }
    }

    return resp.json({
      message: "Cliente actualizado correctamente",
      data: { cli_id: Number(id), ...Object.fromEntries(actualizacion) },
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al actualizar el cliente" });
  }
};

// ELIMINAR CLIENTES
export const deleteCliente = async (req, resp) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return resp.status(400).json({ message: "El ID del cliente debe ser numérico" });
  }

  try {
    const [result] = await conmysql.query(
      "DELETE FROM clientes WHERE cli_id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return resp.status(404).json({ message: "Cliente no encontrado" });
    }

    return resp.json({ message: "Cliente eliminado correctamente" });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al eliminar el cliente" });
  }
};