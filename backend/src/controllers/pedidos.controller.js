import { crearPedidoTransaccion } from '../models/pedidos.model.js';

export async function registrarPedido(req, res) {
  try {
    const { cliente_id, notas, items } = req.body ?? {};

    const clienteId = Number(cliente_id);
    if (!Number.isInteger(clienteId) || clienteId <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo cliente_id es obligatorio y debe ser un entero positivo'
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo items debe ser un arreglo con al menos un producto'
      });
    }

    const itemsNormalizados = [];
    for (const item of items) {
      const productoId = Number(item?.producto_id);
      const cantidad = Number(item?.cantidad);

      if (!Number.isInteger(productoId) || productoId <= 0) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Cada item debe incluir un producto_id entero positivo'
        });
      }

      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Cada item debe incluir una cantidad entera mayor a 0'
        });
      }

      itemsNormalizados.push({ producto_id: productoId, cantidad });
    }

    const notasLimpias =
      typeof notas === 'string' && notas.trim() !== ''
        ? notas.trim().slice(0, 255)
        : null;

    const pedidoCreado = await crearPedidoTransaccion({
      clienteId,
      notas: notasLimpias,
      items: itemsNormalizados
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Pedido registrado correctamente',
      data: pedidoCreado
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        ok: false,
        mensaje: error.message
      });
    }

    console.error('Error al registrar pedido:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al registrar el pedido'
    });
  }
}