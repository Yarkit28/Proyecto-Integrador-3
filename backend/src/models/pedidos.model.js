import crypto from 'node:crypto';
import pool from '../config/db.js';

const ESTADOS_VALIDOS = [
  'pendiente',
  'confirmado',
  'preparacion',
  'entregado',
  'cancelado'
];

const TRANSICIONES_PERMITIDAS = {
  pendiente: ['confirmado', 'cancelado'],
  confirmado: ['preparacion', 'cancelado'],
  preparacion: ['entregado', 'cancelado'],
  entregado: [],
  cancelado: []
};

function generarFolio() {
  const fecha = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const sufijo = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DAN-${fecha}-${sufijo}`;
}

export async function crearPedidoTransaccion({ clienteId, notas = null, items }) {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    const [clientes] = await conexion.query(
      'SELECT id, nombre, correo FROM clientes WHERE id = ? LIMIT 1',
      [clienteId]
    );

    if (clientes.length === 0) {
      const error = new Error('El cliente especificado no existe');
      error.statusCode = 404;
      throw error;
    }

    const cantidadesPorProducto = new Map();
    for (const item of items) {
      const actual = cantidadesPorProducto.get(item.producto_id) || 0;
      cantidadesPorProducto.set(item.producto_id, actual + item.cantidad);
    }

    const idsProductos = [...cantidadesPorProducto.keys()];
    const placeholders = idsProductos.map(() => '?').join(', ');

    const [productosDB] = await conexion.query(
      `SELECT id, nombre, sku, precio, stock_preventa, activo
       FROM productos
       WHERE id IN (${placeholders})
       FOR UPDATE`,
      idsProductos
    );

    if (productosDB.length !== idsProductos.length) {
      const error = new Error('Uno o más productos no existen');
      error.statusCode = 404;
      throw error;
    }

    const mapaProductos = new Map(productosDB.map((p) => [p.id, p]));
    let totalPedido = 0;
    const detallesPreparados = [];

    for (const [productoId, cantidadSolicitada] of cantidadesPorProducto.entries()) {
      const producto = mapaProductos.get(productoId);

      if (!producto.activo) {
        const error = new Error(`El producto "${producto.nombre}" no está disponible`);
        error.statusCode = 400;
        throw error;
      }

      if (producto.stock_preventa < cantidadSolicitada) {
        const error = new Error(
          `Stock de preventa insuficiente para "${producto.nombre}" (disponible: ${producto.stock_preventa})`
        );
        error.statusCode = 409;
        throw error;
      }

      const precioUnitario = Number(producto.precio);
      const subtotal = Number((precioUnitario * cantidadSolicitada).toFixed(2));
      totalPedido = Number((totalPedido + subtotal).toFixed(2));

      detallesPreparados.push({
        productoId,
        cantidad: cantidadSolicitada,
        precioUnitario,
        subtotal
      });
    }

    const folio = generarFolio();
    const [resultadoPedido] = await conexion.query(
      `INSERT INTO pedidos (cliente_id, folio, estado, total, notas)
       VALUES (?, ?, 'pendiente', ?, ?)`,
      [clienteId, folio, totalPedido, notas]
    );

    const pedidoId = resultadoPedido.insertId;

    for (const det of detallesPreparados) {
      await conexion.query(
        `INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [pedidoId, det.productoId, det.cantidad, det.precioUnitario, det.subtotal]
      );

      await conexion.query(
        `UPDATE productos
         SET stock_preventa = stock_preventa - ?
         WHERE id = ? AND stock_preventa >= ?`,
        [det.cantidad, det.productoId, det.cantidad]
      );
    }

    await conexion.commit();

    return {
      id: pedidoId,
      folio,
      cliente_id: clienteId,
      estado: 'pendiente',
      total: totalPedido.toFixed(2),
      notas,
      items: detallesPreparados.map((d) => ({
        producto_id: d.productoId,
        cantidad: d.cantidad,
        precio_unitario: d.precioUnitario.toFixed(2),
        subtotal: d.subtotal.toFixed(2)
      }))
    };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}

export async function obtenerPedidos({ estado, clienteId } = {}) {
  const condiciones = [];
  const parametros = [];

  if (estado) {
    condiciones.push('pe.estado = ?');
    parametros.push(estado);
  }

  if (clienteId) {
    condiciones.push('pe.cliente_id = ?');
    parametros.push(clienteId);
  }

  const whereClause =
    condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT
       pe.id,
       pe.folio,
       pe.estado,
       pe.total,
       pe.notas,
       pe.creado_en,
       cl.id AS cliente_id,
       cl.nombre AS cliente_nombre,
       cl.correo AS cliente_correo
     FROM pedidos pe
     INNER JOIN clientes cl ON pe.cliente_id = cl.id
     ${whereClause}
     ORDER BY pe.id DESC`,
    parametros
  );

  return rows;
}

export async function obtenerPedidoDetallePorId(id) {
  const [pedidos] = await pool.query(
    `SELECT
       pe.id,
       pe.folio,
       pe.estado,
       pe.total,
       pe.notas,
       pe.creado_en,
       cl.id AS cliente_id,
       cl.nombre AS cliente_nombre,
       cl.correo AS cliente_correo,
       cl.telefono AS cliente_telefono
     FROM pedidos pe
     INNER JOIN clientes cl ON pe.cliente_id = cl.id
     WHERE pe.id = ?
     LIMIT 1`,
    [id]
  );

  if (pedidos.length === 0) {
    return null;
  }

  const [items] = await pool.query(
    `SELECT
       dp.id,
       dp.producto_id,
       pr.sku,
       pr.nombre AS producto_nombre,
       dp.cantidad,
       dp.precio_unitario,
       dp.subtotal
     FROM detalle_pedido dp
     INNER JOIN productos pr ON dp.producto_id = pr.id
     WHERE dp.pedido_id = ?
     ORDER BY dp.id ASC`,
    [id]
  );

  return {
    ...pedidos[0],
    items
  };
}

export async function actualizarEstadoPedidoTransaccion(pedidoId, nuevoEstado) {
  if (!ESTADOS_VALIDOS.includes(nuevoEstado)) {
    const error = new Error(
      `Estado inválido. Estados permitidos: ${ESTADOS_VALIDOS.join(', ')}`
    );
    error.statusCode = 400;
    throw error;
  }

  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    const [pedidos] = await conexion.query(
      `SELECT id, estado
       FROM pedidos
       WHERE id = ?
       FOR UPDATE`,
      [pedidoId]
    );

    if (pedidos.length === 0) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      throw error;
    }

    const estadoActual = pedidos[0].estado;

    if (estadoActual === nuevoEstado) {
      await conexion.commit();
      return { pedidoId, estado: estadoActual, sinCambios: true };
    }

    const permitidos = TRANSICIONES_PERMITIDAS[estadoActual] || [];
    if (!permitidos.includes(nuevoEstado)) {
      const error = new Error(
        `No se puede cambiar el estado de "${estadoActual}" a "${nuevoEstado}"`
      );
      error.statusCode = 409;
      throw error;
    }

    if (nuevoEstado === 'cancelado') {
      const [detalles] = await conexion.query(
        `SELECT producto_id, cantidad
         FROM detalle_pedido
         WHERE pedido_id = ?`,
        [pedidoId]
      );

      for (const det of detalles) {
        await conexion.query(
          `UPDATE productos
           SET stock_preventa = stock_preventa + ?
           WHERE id = ?`,
          [det.cantidad, det.producto_id]
        );
      }
    }

    await conexion.query(
      `UPDATE pedidos
       SET estado = ?
       WHERE id = ?`,
      [nuevoEstado, pedidoId]
    );

    await conexion.commit();

    return {
      pedidoId,
      estadoAnterior: estadoActual,
      estado: nuevoEstado,
      sinCambios: false
    };
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}