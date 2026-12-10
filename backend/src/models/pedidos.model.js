import crypto from 'node:crypto';
import pool from '../config/db.js';

function generarFolio() {
  const fecha = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const sufijo = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DAN-${fecha}-${sufijo}`;
}

export async function crearPedidoTransaccion({ clienteId, notas = null, items }) {
  const conexion = await pool.getConnection();

  try {
    await conexion.beginTransaction();

    // 1. Verificar que el cliente exista
    const [clientes] = await conexion.query(
      'SELECT id, nombre, correo FROM clientes WHERE id = ? LIMIT 1',
      [clienteId]
    );

    if (clientes.length === 0) {
      const error = new Error('El cliente especificado no existe');
      error.statusCode = 404;
      throw error;
    }

    // 2. Consolidar cantidades si el mismo producto viene repetido en items
    const cantidadesPorProducto = new Map();
    for (const item of items) {
      const actual = cantidadesPorProducto.get(item.producto_id) || 0;
      cantidadesPorProducto.set(item.producto_id, actual + item.cantidad);
    }

    const idsProductos = [...cantidadesPorProducto.keys()];
    const placeholders = idsProductos.map(() => '?').join(', ');

    // 3. Bloquear productos y validar disponibilidad y stock_preventa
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

    // 4. Insertar encabezado en pedidos
    const folio = generarFolio();
    const [resultadoPedido] = await conexion.query(
      `INSERT INTO pedidos (cliente_id, folio, estado, total, notas)
       VALUES (?, ?, 'pendiente', ?, ?)`,
      [clienteId, folio, totalPedido, notas]
    );

    const pedidoId = resultadoPedido.insertId;

    // 5. Insertar detalle_pedido y descontar stock_preventa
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