import pool from '../config/db.js';

export async function obtenerProductosActivos({ categoriaId, busqueda } = {}) {
  const condiciones = ['p.activo = 1'];
  const parametros = [];

  if (categoriaId) {
    condiciones.push('p.categoria_id = ?');
    parametros.push(categoriaId);
  }

  if (busqueda) {
    condiciones.push('(p.nombre LIKE ? OR p.descripcion LIKE ? OR p.sku LIKE ?)');
    const patron = `%${busqueda}%`;
    parametros.push(patron, patron, patron);
  }

  const sql = `
    SELECT
      p.id,
      p.categoria_id,
      c.nombre AS categoria_nombre,
      p.sku,
      p.nombre,
      p.descripcion,
      p.precio,
      p.stock_preventa,
      p.imagen_url,
      p.activo,
      p.creado_en,
      p.actualizado_en
    FROM productos p
    INNER JOIN categorias c ON p.categoria_id = c.id
    WHERE ${condiciones.join(' AND ')}
    ORDER BY p.id ASC
  `;

  const [rows] = await pool.query(sql, parametros);
  return rows;
}

export async function obtenerProductoPorId(id) {
  const [rows] = await pool.query(
    `SELECT
       p.id,
       p.categoria_id,
       c.nombre AS categoria_nombre,
       p.sku,
       p.nombre,
       p.descripcion,
       p.precio,
       p.stock_preventa,
       p.imagen_url,
       p.activo,
       p.creado_en,
       p.actualizado_en
     FROM productos p
     INNER JOIN categorias c ON p.categoria_id = c.id
     WHERE p.id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

export async function crearProducto({
  categoriaId,
  sku,
  nombre,
  descripcion = null,
  precio,
  stockPreventa = 0,
  imagenUrl = null
}) {
  const [categorias] = await pool.query(
    `SELECT id, activa
     FROM categorias
     WHERE id = ?
     LIMIT 1`,
    [categoriaId]
  );

  if (categorias.length === 0 || !categorias[0].activa) {
    const error = new Error('La categoría indicada no existe o no está activa');
    error.statusCode = 400;
    throw error;
  }

  const [resultado] = await pool.query(
    `INSERT INTO productos (
       categoria_id,
       sku,
       nombre,
       descripcion,
       precio,
       stock_preventa,
       imagen_url
     )
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [categoriaId, sku, nombre, descripcion, precio, stockPreventa, imagenUrl]
  );

  return obtenerProductoPorId(resultado.insertId);
}

export async function actualizarProductoPorId(id, campos) {
  const columnas = [];
  const valores = [];

  const mapaColumnas = {
    categoriaId: 'categoria_id',
    sku: 'sku',
    nombre: 'nombre',
    descripcion: 'descripcion',
    precio: 'precio',
    stockPreventa: 'stock_preventa',
    imagenUrl: 'imagen_url',
    activo: 'activo'
  };

  for (const [clave, valor] of Object.entries(campos)) {
    const columnaSql = mapaColumnas[clave];
    if (columnaSql && valor !== undefined) {
      columnas.push(`${columnaSql} = ?`);
      valores.push(valor);
    }
  }

  if (columnas.length === 0) {
    return null;
  }

  valores.push(id);

  const [resultado] = await pool.query(
    `UPDATE productos
     SET ${columnas.join(', ')}
     WHERE id = ?`,
    valores
  );

  if (resultado.affectedRows === 0) {
    return null;
  }

  return obtenerProductoPorId(id);
}

export async function desactivarProductoPorId(id) {
  const [resultado] = await pool.query(
    `UPDATE productos
     SET activo = 0
     WHERE id = ?`,
    [id]
  );

  return resultado.affectedRows > 0;
}

export async function eliminarProductoFisicoPorId(id) {
  const [resultado] = await pool.query(
    `DELETE FROM productos
     WHERE id = ?`,
    [id]
  );

  return resultado.affectedRows > 0;
}