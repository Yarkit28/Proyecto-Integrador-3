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
     WHERE p.id = ? AND p.activo = 1
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}