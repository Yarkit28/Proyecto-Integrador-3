import pool from '../config/db.js';

export async function obtenerCategoriasActivas() {
  const [rows] = await pool.query(
    `SELECT
       id,
       nombre,
       descripcion,
       activa,
       creado_en
     FROM categorias
     WHERE activa = 1
     ORDER BY id ASC`
  );

  return rows;
}