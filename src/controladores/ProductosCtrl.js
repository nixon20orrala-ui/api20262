import { conmysql } from "../bd.js";

// Listar productos
export const getProductos = async (req, resp) => {
  try {
    const [result] = await conmysql.query("SELECT * FROM productos");

    return resp.json({
      total: result.length,
      data: result,
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al obtener los productos" });
  }
};

// Buscar producto por ID
export const getProductoXID = async (req, resp) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return resp.status(400).json({ message: "El ID del producto debe ser numérico" });
  }

  try {
    const [result] = await conmysql.query(
      "SELECT * FROM productos WHERE prod_id = ?",
      [id]
    );

    if (result.length === 0) {
      return resp.status(404).json({ message: "Producto no encontrado" });
    }

    return resp.json({
      total: result.length,
      data: result[0],
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al obtener el producto" });
  }
};

// Insertar producto
export const postProducto = async (req, res) => {
    try {
        const {
            prod_codigo,
            prod_nombre,
            prod_descripcion,
            prod_stock,
            prod_stock_minimo,
            prod_precio,
            prod_activo
        } = req.body;

        // Obtener nombre de la imagen
        const imagen = req.file
            ? `/uploads/${req.file.filename}`
            : null;

        console.log("Datos del producto:", req.body);
        console.log("Archivo de imagen:", req.file);

        // Insertar producto
        const [result] = await conmysql.query(
            `INSERT INTO productos (
                prod_codigo,
                prod_nombre,
                prod_descripcion,
                prod_stock,
                prod_stock_minimo,
                prod_precio,
                prod_activo,
                prod_imagen
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                prod_codigo,
                prod_nombre,
                prod_descripcion,
                prod_stock,
                prod_stock_minimo,
                prod_precio,
                prod_activo,
                imagen
            ]
        );

        return res.status(201).json({
            ok: true,
            id: result.insertId,
            message: "Producto creado con éxito",
           
        });

    } catch (error) {
        console.error("Error al registrar producto:", error);

        return res.status(500).json({
            ok: false,
            message: "Error al registrar el producto",
            error: error.message
        });
    }
};



// Modificar producto con PUT
export const putProducto = async (req, resp) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return resp.status(400).json({ message: "El ID del producto debe ser numérico" });
  }

  const {
    prod_codigo,
    prod_nombre,
  } = req.body ?? {};
  const prod_stock = Number(req.body?.prod_stock);
  const prod_precio = Number(req.body?.prod_precio);
  const prod_activo = Number(req.body?.prod_activo);
  const prod_imagen = req.file
    ? `/uploads/${req.file.filename}`
    : req.body?.prod_imagen ?? null;

  const camposInvalidos = [];
  if (typeof prod_codigo !== "string" || !prod_codigo.trim()) {
    camposInvalidos.push("prod_codigo");
  }
  if (typeof prod_nombre !== "string" || !prod_nombre.trim()) {
    camposInvalidos.push("prod_nombre");
  }
  if (!Number.isInteger(prod_stock) || prod_stock < 0) {
    camposInvalidos.push("prod_stock");
  }
  if (typeof prod_precio !== "number" || !Number.isFinite(prod_precio) || prod_precio < 0) {
    camposInvalidos.push("prod_precio");
  }
  if (prod_activo !== 0 && prod_activo !== 1) {
    camposInvalidos.push("prod_activo");
  }
  if (prod_imagen !== null && typeof prod_imagen !== "string") {
    camposInvalidos.push("prod_imagen");
  }

  if (camposInvalidos.length > 0) {
    return resp.status(400).json({
      message: "Faltan campos obligatorios o contienen valores inválidos",
      campos: camposInvalidos,
    });
  }

  const producto = {
    prod_codigo: prod_codigo.trim(),
    prod_nombre: prod_nombre.trim(),
    prod_stock,
    prod_precio,
    prod_activo,
    prod_imagen,
  };

  try {
    const [result] = await conmysql.query(
      `UPDATE productos
       SET prod_codigo = ?, prod_nombre = ?, prod_stock = ?, prod_precio = ?,
           prod_activo = ?, prod_imagen = ?
       WHERE prod_id = ?`,
      [
        producto.prod_codigo,
        producto.prod_nombre,
        producto.prod_stock,
        producto.prod_precio,
        producto.prod_activo,
        producto.prod_imagen,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      const [existing] = await conmysql.query(
        "SELECT prod_id FROM productos WHERE prod_id = ?",
        [id]
      );

      if (existing.length === 0) {
        return resp.status(404).json({ message: "Producto no encontrado" });
      }
    }

    return resp.json({
      message: "Producto actualizado correctamente",
      data: { prod_id: Number(id), ...producto },
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al actualizar el producto" });
  }
};

// Modificar producto con PATCH
export const patchProducto = async (req, resp) => {
  const { id } = req.params;
  const camposPermitidos = [
    "prod_codigo",
    "prod_nombre",
    "prod_stock",
    "prod_precio",
    "prod_activo",
    "prod_imagen",
  ];

  if (!/^\d+$/.test(id)) {
    return resp.status(400).json({ message: "El ID del producto debe ser numérico" });
  }

  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return resp.status(400).json({ message: "El cuerpo de la solicitud debe ser un objeto JSON" });
  }

  const camposEnviados = Object.entries(req.body);
  if (camposEnviados.length === 0) {
    return resp.status(400).json({ message: "Debes enviar al menos un campo para actualizar" });
  }

  const camposNoPermitidos = camposEnviados
    .map(([campo]) => campo)
    .filter((campo) => !camposPermitidos.includes(campo));
  if (camposNoPermitidos.length > 0) {
    return resp.status(400).json({
      message: "La solicitud contiene campos no permitidos",
      campos: camposNoPermitidos,
    });
  }

  const camposInvalidos = [];
  for (const [campo, valor] of camposEnviados) {
    if (campo === "prod_codigo" || campo === "prod_nombre") {
      if (typeof valor !== "string" || !valor.trim()) {
        camposInvalidos.push(campo);
      }
    } else if (campo === "prod_stock") {
      if (!Number.isInteger(valor) || valor < 0) {
        camposInvalidos.push(campo);
      }
    } else if (campo === "prod_precio") {
      if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
        camposInvalidos.push(campo);
      }
    } else if (campo === "prod_activo") {
      if (valor !== 0 && valor !== 1) {
        camposInvalidos.push(campo);
      }
    } else if (campo === "prod_imagen") {
      if (valor !== null && typeof valor !== "string") {
        camposInvalidos.push(campo);
      }
    }
  }

  if (camposInvalidos.length > 0) {
    return resp.status(400).json({
      message: "Algunos campos tienen valores inválidos",
      campos: camposInvalidos,
    });
  }

  const asignaciones = camposEnviados
    .map(([campo]) => `${campo} = ?`)
    .join(", ");
  const valores = camposEnviados.map(([campo, valor]) =>
    campo === "prod_codigo" || campo === "prod_nombre" ? valor.trim() : valor
  );

  try {
    const [result] = await conmysql.query(
      `UPDATE productos SET ${asignaciones} WHERE prod_id = ?`,
      [...valores, id]
    );

    if (result.affectedRows === 0) {
      const [existing] = await conmysql.query(
        "SELECT prod_id FROM productos WHERE prod_id = ?",
        [id]
      );

      if (existing.length === 0) {
        return resp.status(404).json({ message: "Producto no encontrado" });
      }
    }

    return resp.json({
      message: "Producto actualizado correctamente",
      data: { prod_id: Number(id), ...Object.fromEntries(camposEnviados) },
    });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al actualizar el producto" });
  }
};

// Eliminar producto
export const deleteProducto = async (req, resp) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return resp.status(400).json({ message: "El ID del producto debe ser numérico" });
  }

  try {
    const [result] = await conmysql.query(
      "DELETE FROM productos WHERE prod_id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return resp.status(404).json({ message: "Producto no encontrado" });
    }

    return resp.json({ message: "Producto eliminado correctamente" });
  } catch (error) {
    console.error(error);
    return resp.status(500).json({ message: "Error al eliminar el producto" });
  }
};