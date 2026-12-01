import { conmysql } from "../bd.js";

const normalizarEnteroPositivo = (valor) => {
  if (
    (typeof valor !== "number" && typeof valor !== "string") ||
    !/^\d+$/.test(String(valor))
  ) {
    return null;
  }

  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
};

const obtenerDetallesPedido = async (conexion, pedId) => {
  const [detalles] = await conexion.query(
    `SELECT d.det_id, d.ped_id, d.prod_id, p.prod_codigo, p.prod_nombre,
            d.det_cantidad, d.det_precio, d.det_subtotal
     FROM pedidos_detalle d
     INNER JOIN productos p ON p.prod_id = d.prod_id
     WHERE d.ped_id = ?
     ORDER BY d.det_id`,
    [pedId]
  );

  return detalles;
};

const obtenerPedido = async (conexion, pedId) => {
  const [pedidos] = await conexion.query(
    `SELECT p.*, c.cli_nombre, u.usr_nombre
     FROM pedidos p
     INNER JOIN clientes c ON c.cli_id = p.cli_id
     INNER JOIN usuarios u ON u.usr_id = p.usr_id
     WHERE p.ped_id = ?`,
    [pedId]
  );

  if (pedidos.length === 0) {
    return null;
  }

  return {
    ...pedidos[0],
    detalles: await obtenerDetallesPedido(conexion, pedId),
  };
};

// Listar pedidos con sus detalles
export const getPedidos = async (req, resp) => {
  try {
    const [pedidos] = await conmysql.query(
      `SELECT p.*, c.cli_nombre, u.usr_nombre
       FROM pedidos p
       INNER JOIN clientes c ON c.cli_id = p.cli_id
       INNER JOIN usuarios u ON u.usr_id = p.usr_id
       ORDER BY p.ped_fecha DESC, p.ped_id DESC`
    );

    if (pedidos.length === 0) {
      return resp.json({ total: 0, data: [] });
    }

    const ids = pedidos.map(({ ped_id }) => ped_id);
    const placeholders = ids.map(() => "?").join(", ");
    const [detalles] = await conmysql.query(
      `SELECT d.det_id, d.ped_id, d.prod_id, p.prod_codigo, p.prod_nombre,
              d.det_cantidad, d.det_precio, d.det_subtotal
       FROM pedidos_detalle d
       INNER JOIN productos p ON p.prod_id = d.prod_id
       WHERE d.ped_id IN (${placeholders})
       ORDER BY d.det_id`,
      ids
    );
    const detallesPorPedido = new Map();

    for (const detalle of detalles) {
      const pedidoDetalles = detallesPorPedido.get(detalle.ped_id) ?? [];
      pedidoDetalles.push(detalle);
      detallesPorPedido.set(detalle.ped_id, pedidoDetalles);
    }

    return resp.json({
      total: pedidos.length,
      data: pedidos.map((pedido) => ({
        ...pedido,
        detalles: detallesPorPedido.get(pedido.ped_id) ?? [],
      })),
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al obtener los pedidos" });
  }
};

// Buscar pedido por ID, incluidos sus detalles
export const getPedidoXID = async (req, resp) => {
  const pedId = normalizarEnteroPositivo(req.params.id);
  if (pedId === null) {
    return resp.status(400).json({ message: "El ID del pedido debe ser numérico" });
  }

  try {
    const pedido = await obtenerPedido(conmysql, pedId);
    if (!pedido) {
      return resp.status(404).json({ message: "Pedido no encontrado" });
    }

    return resp.json({ total: 1, data: pedido });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al obtener el pedido" });
  }
};

// Crear encabezado y detalles como una sola operación atómica
export const postPedido = async (req, resp) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return resp.status(400).json({ message: "El cuerpo de la solicitud debe ser un objeto JSON" });
  }

  const cliId = normalizarEnteroPositivo(body.cli_id);
  const usrId = normalizarEnteroPositivo(req.usuario?.usr_id);
  const observacion = body.ped_observacion ?? null;
  const detalles = body.detalles;

  if (cliId === null) {
    return resp.status(400).json({ message: "cli_id debe ser un entero positivo" });
  }
  if (usrId === null) {
    return resp.status(401).json({ message: "El token no contiene un usuario válido" });
  }
  if (observacion !== null && (typeof observacion !== "string" || observacion.length > 255)) {
    return resp.status(400).json({
      message: "ped_observacion debe ser texto de hasta 255 caracteres o null",
    });
  }
  if (!Array.isArray(detalles) || detalles.length === 0) {
    return resp.status(400).json({ message: "Debes enviar al menos un detalle en el pedido" });
  }

  const detallesNormalizados = [];
  const productosVistos = new Set();
  for (const detalle of detalles) {
    if (!detalle || typeof detalle !== "object" || Array.isArray(detalle)) {
      return resp.status(400).json({ message: "Cada detalle debe ser un objeto" });
    }

    const prodId = normalizarEnteroPositivo(detalle.prod_id);
    const cantidad = normalizarEnteroPositivo(detalle.det_cantidad);
    if (prodId === null || cantidad === null) {
      return resp.status(400).json({
        message: "Cada detalle requiere prod_id y det_cantidad como enteros positivos",
      });
    }
    if (productosVistos.has(prodId)) {
      return resp.status(400).json({
        message: "No repitas productos; consolida su cantidad en un solo detalle",
        prod_id: prodId,
      });
    }

    productosVistos.add(prodId);
    detallesNormalizados.push({ prod_id: prodId, det_cantidad: cantidad });
  }

  let conexion;
  let transaccionIniciada = false;
  let bloqueoAdquirido = false;
  let descartarConexion = false;

  try {
    conexion = await conmysql.getConnection();
    await conexion.beginTransaction();
    transaccionIniciada = true;

    const [bloqueos] = await conexion.query(
      "SELECT GET_LOCK(?, 10) AS adquirido",
      ["api20262_pedidos_numero"]
    );
    bloqueoAdquirido = bloqueos[0]?.adquirido === 1;
    if (!bloqueoAdquirido) {
      const error = new Error("No se pudo reservar un número de pedido");
      error.statusCode = 503;
      throw error;
    }

    const [clientes] = await conexion.query(
      "SELECT cli_id FROM clientes WHERE cli_id = ? AND cli_activo = 1",
      [cliId]
    );
    if (clientes.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return resp.status(404).json({ message: "Cliente no encontrado o inactivo" });
    }

    const [usuarios] = await conexion.query(
      "SELECT usr_id FROM usuarios WHERE usr_id = ? AND usr_activo = 1",
      [usrId]
    );
    if (usuarios.length === 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return resp.status(401).json({ message: "El usuario autenticado no existe o está inactivo" });
    }

    const productoIds = detallesNormalizados.map(({ prod_id }) => prod_id);
    const placeholders = productoIds.map(() => "?").join(", ");
    const [productos] = await conexion.query(
      `SELECT prod_id, prod_precio
       FROM productos
       WHERE prod_id IN (${placeholders}) AND prod_activo = 1
       FOR UPDATE`,
      productoIds
    );
    const productosPorId = new Map(productos.map((producto) => [producto.prod_id, producto]));
    const productosNoDisponibles = productoIds.filter((id) => !productosPorId.has(id));
    if (productosNoDisponibles.length > 0) {
      await conexion.rollback();
      transaccionIniciada = false;
      return resp.status(400).json({
        message: "Hay productos inexistentes o inactivos en el pedido",
        prod_ids: productosNoDisponibles,
      });
    }

    const anio = new Date().getFullYear();
    const [numeros] = await conexion.query(
      `SELECT COALESCE(
                MAX(CAST(SUBSTRING_INDEX(ped_numero, '-', -1) AS UNSIGNED)),
                0
              ) AS ultimo
       FROM pedidos
       WHERE ped_numero LIKE ?`,
      [`PED-${anio}-%`]
    );
    const siguienteNumero = Number(numeros[0].ultimo) + 1;
    const pedNumero = `PED-${anio}-${String(siguienteNumero).padStart(4, "0")}`;

    const [resultadoPedido] = await conexion.query(
      `INSERT INTO pedidos (ped_numero, cli_id, usr_id, ped_observacion)
       VALUES (?, ?, ?, ?)`,
      [pedNumero, cliId, usrId, observacion?.trim() || null]
    );

    for (const detalle of detallesNormalizados) {
      const producto = productosPorId.get(detalle.prod_id);
      await conexion.query(
        `INSERT INTO pedidos_detalle (ped_id, prod_id, det_cantidad, det_precio)
         VALUES (?, ?, ?, ?)`,
        [resultadoPedido.insertId, detalle.prod_id, detalle.det_cantidad, producto.prod_precio]
      );
    }

    const pedido = await obtenerPedido(conexion, resultadoPedido.insertId);
    await conexion.commit();
    transaccionIniciada = false;

    return resp.status(201).json({
      message: "Pedido creado correctamente",
      data: pedido,
    });
  } catch (error) {
    console.error(error);
    if (transaccionIniciada) {
      try {
        await conexion.rollback();
      } catch (rollbackError) {
        console.error("Error al revertir la transacción del pedido:", rollbackError);
      }
    }

    return resp.status(error.statusCode ?? 500).json({
      message: error.statusCode
        ? error.message
        : "Error al crear el pedido; no se guardaron sus datos",
    });
  } finally {
    if (conexion && bloqueoAdquirido) {
      try {
        const [resultadoBloqueo] = await conexion.query(
          "SELECT RELEASE_LOCK(?) AS liberado",
          ["api20262_pedidos_numero"]
        );
        if (resultadoBloqueo[0]?.liberado !== 1) {
          console.error("No se pudo confirmar la liberación del bloqueo de numeración de pedidos");
          descartarConexion = true;
        }
      } catch (error) {
        console.error("Error al liberar el bloqueo de numeración de pedidos:", error);
        descartarConexion = true;
      }
    }

    if (conexion) {
      if (descartarConexion) {
        conexion.destroy();
      } else {
        conexion.release();
      }
    }
  }
};
