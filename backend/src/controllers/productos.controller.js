import {
  obtenerProductosActivos,
  obtenerProductoPorId
} from '../models/productos.model.js';

export async function listarProductos(req, res) {
  try {
    const productos = await obtenerProductosActivos();
    return res.status(200).json({
      ok: true,
      total: productos.length,
      data: productos
    });
  } catch (error) {
    console.error('Error al obtener productos:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar los productos'
    });
  }
}

export async function obtenerProducto(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id del producto debe ser un número entero positivo'
      });
    }

    const producto = await obtenerProductoPorId(id);

    if (!producto) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Producto no encontrado'
      });
    }

    return res.status(200).json({
      ok: true,
      data: producto
    });
  } catch (error) {
    console.error('Error al obtener producto por id:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar el producto'
    });
  }
}