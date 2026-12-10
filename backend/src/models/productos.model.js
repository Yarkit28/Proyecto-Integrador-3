import pool from '../config/db.js';

export async function obtenerProductosActivos() {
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
     WHERE p.activo = 1
     ORDER BY p.id ASC`
  );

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
     WHERE p.id = ? AND p.activo = 1
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}