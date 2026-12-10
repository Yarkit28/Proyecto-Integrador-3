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

export async function obtenerCategoriaPorId(id) {
  const [rows] = await pool.query(
    `SELECT
       id,
       nombre,
       descripcion,
       activa,
       creado_en
     FROM categorias
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

export async function crearCategoria({ nombre, descripcion = null }) {
  const [resultado] = await pool.query(
    `INSERT INTO categorias (nombre, descripcion)
     VALUES (?, ?)`,
    [nombre, descripcion]
  );

  return obtenerCategoriaPorId(resultado.insertId);
}

export async function actualizarCategoriaPorId(id, campos) {
  const columnas = [];
  const valores = [];

  const mapaColumnas = {
    nombre: 'nombre',
    descripcion: 'descripcion',
    activa: 'activa'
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
    `UPDATE categorias
     SET ${columnas.join(', ')}
     WHERE id = ?`,
    valores
  );

  if (resultado.affectedRows === 0) {
    return null;
  }

  return obtenerCategoriaPorId(id);
}

export async function desactivarCategoriaPorId(id) {
  const [resultado] = await pool.query(
    `UPDATE categorias
     SET activa = 0
     WHERE id = ?`,
    [id]
  );

  return resultado.affectedRows > 0;
}