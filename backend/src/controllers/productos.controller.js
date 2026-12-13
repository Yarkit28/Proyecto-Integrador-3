import {
  obtenerProductosActivos,
  obtenerProductoPorId,
  crearProducto,
  actualizarProductoPorId,
  desactivarProductoPorId
} from '../models/productos.model.js';

function validarIdEntero(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export async function listarProductos(req, res) {
  try {
    const { categoria_id, q } = req.query;
    const filtros = {};

    if (categoria_id !== undefined && categoria_id !== '') {
      const categoriaId = validarIdEntero(categoria_id);
      if (!categoriaId) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El parámetro categoria_id debe ser un número entero positivo'
        });
      }
      filtros.categoriaId = categoriaId;
    }

    if (typeof q === 'string' && q.trim() !== '') {
      filtros.busqueda = q.trim();
    }

    const productos = await obtenerProductosActivos(filtros);

    return res.status(200).json({
      ok: true,
      total: productos.length,
      filtrosAplicados: {
        categoria_id: filtros.categoriaId ?? null,
        q: filtros.busqueda ?? null
      },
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
    const id = validarIdEntero(req.params.id);

    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id del producto debe ser un número entero positivo'
      });
    }

    const producto = await obtenerProductoPorId(id);

    if (!producto || !producto.activo) {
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

export async function registrarProducto(req, res) {
  try {
    const {
      categoria_id,
      sku,
      nombre,
      descripcion,
      precio,
      stock_preventa,
      imagen_url
    } = req.body ?? {};

    const categoriaId = validarIdEntero(categoria_id);
    if (!categoriaId) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo categoria_id es obligatorio y debe ser un entero positivo'
      });
    }

    if (typeof sku !== 'string' || sku.trim() === '') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo sku es obligatorio y debe ser un texto no vacío'
      });
    }

    if (typeof nombre !== 'string' || nombre.trim() === '') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo nombre es obligatorio y debe ser un texto no vacío'
      });
    }

    const precioNumero = Number(precio);
    if (precio === undefined || !Number.isFinite(precioNumero) || precioNumero < 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo precio es obligatorio y debe ser un número mayor o igual a 0'
      });
    }

    let stockNumero = 0;
    if (stock_preventa !== undefined) {
      stockNumero = Number(stock_preventa);
      if (!Number.isInteger(stockNumero) || stockNumero < 0) {
        return res.status(400).json({
          ok: false,
          mensaje: 'El campo stock_preventa debe ser un entero mayor o igual a 0'
        });
      }
    }

    const descripcionLimpia =
      typeof descripcion === 'string' && descripcion.trim() !== ''
        ? descripcion.trim()
        : null;

    const imagenLimpia =
      typeof imagen_url === 'string' && imagen_url.trim() !== ''
        ? imagen_url.trim().slice(0, 255)
        : null;

    const productoCreado = await crearProducto({
      categoriaId,
      sku: sku.trim().slice(0, 50),
      nombre: nombre.trim().slice(0, 150),
      descripcion: descripcionLimpia,
      precio: Number(precioNumero.toFixed(2)),
      stockPreventa: stockNumero,
      imagenUrl: imagenLimpia
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Producto registrado correctamente',
      data: productoCreado
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        ok: false,
        mensaje: error.message
      });
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe un producto con ese SKU'
      });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        ok: false,
        mensaje: 'La categoría indicada no existe'
      });
    }

    console.error('Error al crear producto:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al crear el producto'
    });
  }
}

export async function actualizarProducto(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id del producto debe ser un número entero positivo'
      });
    }

    const body = req.body ?? {};
    const campos = {};

    if (body.categoria_id !== undefined) {
      const categoriaId = validarIdEntero(body.categoria_id);
      if (!categoriaId) {
        return res.status(400).json({
          ok: false,
          mensaje: 'categoria_id debe ser un número entero positivo'
        });
      }
      campos.categoriaId = categoriaId;
    }

    if (body.sku !== undefined) {
      if (typeof body.sku !== 'string' || body.sku.trim() === '') {
        return res.status(400).json({
          ok: false,
          mensaje: 'sku debe ser un texto no vacío'
        });
      }
      campos.sku = body.sku.trim().slice(0, 50);
    }

    if (body.nombre !== undefined) {
      if (typeof body.nombre !== 'string' || body.nombre.trim() === '') {
        return res.status(400).json({
          ok: false,
          mensaje: 'nombre debe ser un texto no vacío'
        });
      }
      campos.nombre = body.nombre.trim().slice(0, 150);
    }

    if (body.descripcion !== undefined) {
      campos.descripcion =
        body.descripcion === null ? null : String(body.descripcion).trim();
    }

    if (body.precio !== undefined) {
      const precio = Number(body.precio);
      if (!Number.isFinite(precio) || precio < 0) {
        return res.status(400).json({
          ok: false,
          mensaje: 'precio debe ser un número mayor o igual a 0'
        });
      }
      campos.precio = Number(precio.toFixed(2));
    }

    if (body.stock_preventa !== undefined) {
      const stock = Number(body.stock_preventa);
      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({
          ok: false,
          mensaje: 'stock_preventa debe ser un número entero mayor o igual a 0'
        });
      }
      campos.stockPreventa = stock;
    }

    if (body.imagen_url !== undefined) {
      campos.imagenUrl =
        body.imagen_url === null ? null : String(body.imagen_url).trim().slice(0, 255);
    }

    if (body.activo !== undefined) {
      if (body.activo === 0 || body.activo === 1 || typeof body.activo === 'boolean') {
        campos.activo = body.activo ? 1 : 0;
      } else {
        return res.status(400).json({
          ok: false,
          mensaje: 'activo debe ser 0, 1 o booleano'
        });
      }
    }

    if (Object.keys(campos).length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Envía al menos un campo válido para actualizar el producto'
      });
    }

    const productoActualizado = await actualizarProductoPorId(id, campos);

    if (!productoActualizado) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Producto no encontrado'
      });
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Producto actualizado correctamente',
      data: productoActualizado
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        ok: false,
        mensaje: error.message
      });
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe un producto con ese SKU'
      });
    }

    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        ok: false,
        mensaje: 'La categoría indicada no existe'
      });
    }

    console.error('Error al actualizar producto:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al actualizar el producto'
    });
  }
}

export async function eliminarProducto(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id del producto debe ser un número entero positivo'
      });
    }

    const existente = await obtenerProductoPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Producto no encontrado'
      });
    }

    if (!existente.activo) {
      return res.status(200).json({
        ok: true,
        mensaje: 'El producto ya estaba inactivo'
      });
    }

    await desactivarProductoPorId(id);
    return res.status(200).json({
      ok: true,
      mensaje: 'Producto desactivado correctamente (soft delete)'
    });
  } catch (error) {
    console.error('Error al desactivar producto:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al desactivar el producto'
    });
  }
}