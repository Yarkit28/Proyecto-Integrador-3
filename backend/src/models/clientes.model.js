import pool from '../config/db.js';

export async function obtenerClientes({ busqueda } = {}) {
  const condiciones = [];
  const parametros = [];

  if (busqueda) {
    condiciones.push('(nombre LIKE ? OR correo LIKE ? OR telefono LIKE ?)');
    const patron = `%${busqueda}%`;
    parametros.push(patron, patron, patron);
  }

  const whereClause =
    condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT
       id,
       nombre,
       correo,
       telefono,
       direccion,
       creado_en
     FROM clientes
     ${whereClause}
     ORDER BY id DESC`,
    parametros
  );

  return rows;
}

export async function obtenerClientePorId(id) {
  const [rows] = await pool.query(
    `SELECT
       id,
       nombre,
       correo,
       telefono,
       direccion,
       creado_en
     FROM clientes
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

export async function crearCliente({
  nombre,
  correo,
  telefono = null,
  direccion = null
}) {
  const [resultado] = await pool.query(
    `INSERT INTO clientes (nombre, correo, telefono, direccion)
     VALUES (?, ?, ?, ?)`,
    [nombre, correo, telefono, direccion]
  );

  return obtenerClientePorId(resultado.insertId);
}