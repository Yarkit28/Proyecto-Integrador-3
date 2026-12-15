import {
  crearPedidoTransaccion,
  obtenerPedidos,
  obtenerPedidoDetallePorId,
  actualizarEstadoPedidoTransaccion
} from '../models/pedidos.model.js';

const ESTADOS_PERMITIDOS = [
  'pendiente',
  'confirmado',
  'preparacion',
  'entregado',
  'cancelado'
];

function validarIdEntero(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export async function registrarPedido(req, res) {
  try {
    const { cliente_id, notas, items } = req.body ?? {};
    const rol = req.usuario?.rol;

    let clienteId;
    if (rol === 'cliente') {
      clienteId = validarIdEntero(req.usuario?.cliente_id);
      if (!clienteId) {
        return res.status(403).json({
          ok: false,
          mensaje: 'Tu usuario no tiene un perfil de cliente asociado'
        });
      }
    } else {
      clienteId = validarIdEntero(cliente_id ?? req.usuario?.cliente_id);
      if (!clienteId) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El campo cliente_id es obligatorio y debe ser un entero positivo'
        });
      }
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo items debe ser un arreglo con al menos un producto'
      });
    }

    const itemsNormalizados = [];
    for (const item of items) {
      const productoId = validarIdEntero(item?.producto_id);
      const cantidad = validarIdEntero(item?.cantidad);

      if (!productoId) {
        return res.status(400).json({
          ok: false,
          mensaje: 'Cada item debe incluir un producto_id entero positivo'
        });
      }

      if (!cantidad) {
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

export async function listarPedidos(req, res) {
  try {
    const { estado, cliente_id } = req.query;
    const filtros = {};

    if (estado !== undefined && estado !== '') {
      if (typeof estado !== 'string' || !ESTADOS_PERMITIDOS.includes(estado)) {
        return res.status(400).json({
          ok: false,
          mensaje: `Estado no válido. Usa uno de: ${ESTADOS_PERMITIDOS.join(', ')}`
        });
      }
      filtros.estado = estado;
    }

    if (req.usuario?.rol === 'cliente') {
      const clienteIdToken = validarIdEntero(req.usuario?.cliente_id);
      if (!clienteIdToken) {
        return res.status(403).json({
          ok: false,
          mensaje: 'Tu usuario no tiene un perfil de cliente asociado'
        });
      }
      filtros.clienteId = clienteIdToken;
    } else if (cliente_id !== undefined && cliente_id !== '') {
      const clienteId = validarIdEntero(cliente_id);
      if (!clienteId) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El parámetro cliente_id debe ser un entero positivo'
        });
      }
      filtros.clienteId = clienteId;
    }

    const pedidos = await obtenerPedidos(filtros);

    return res.status(200).json({
      ok: true,
      total: pedidos.length,
      data: pedidos
    });
  } catch (error) {
    console.error('Error al listar pedidos:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar los pedidos'
    });
  }
}

export async function obtenerPedido(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id del pedido debe ser un entero positivo'
      });
    }

    const pedido = await obtenerPedidoDetallePorId(id);
    if (!pedido) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Pedido no encontrado'
      });
    }

    if (req.usuario?.rol === 'cliente') {
      const clienteIdToken = validarIdEntero(req.usuario?.cliente_id);
      if (!clienteIdToken || Number(pedido.cliente_id) !== clienteIdToken) {
        return res.status(403).json({
          ok: false,
          mensaje: 'No tienes permiso para consultar este pedido'
        });
      }
    }

    return res.status(200).json({
      ok: true,
      data: pedido
    });
  } catch (error) {
    console.error('Error al consultar detalle del pedido:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar el pedido'
    });
  }
}

export async function cambiarEstadoPedido(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id del pedido debe ser un entero positivo'
      });
    }

    const { estado } = req.body ?? {};
    if (typeof estado !== 'string' || estado.trim() === '') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo estado es obligatorio'
      });
    }

    const resultado = await actualizarEstadoPedidoTransaccion(
      id,
      estado.trim()
    );

    const pedidoActualizado = await obtenerPedidoDetallePorId(id);

    return res.status(200).json({
      ok: true,
      mensaje: resultado.sinCambios
        ? 'El pedido ya tenía ese estado'
        : `Estado actualizado a "${resultado.estado}"`,
      data: pedidoActualizado
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        ok: false,
        mensaje: error.message
      });
    }

    console.error('Error al cambiar estado del pedido:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al actualizar el estado del pedido'
    });
  }
}