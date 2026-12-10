import {
  obtenerCategoriasActivas,
  obtenerCategoriaPorId,
  crearCategoria,
  actualizarCategoriaPorId,
  desactivarCategoriaPorId
} from '../models/categorias.model.js';

function validarIdEntero(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export async function listarCategorias(req, res) {
  try {
    const categorias = await obtenerCategoriasActivas();
    return res.status(200).json({
      ok: true,
      total: categorias.length,
      data: categorias
    });
  } catch (error) {
    console.error('Error al obtener categorías:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar las categorías'
    });
  }
}

export async function obtenerCategoria(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id de la categoría debe ser un número entero positivo'
      });
    }

    const categoria = await obtenerCategoriaPorId(id);
    if (!categoria || !categoria.activa) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Categoría no encontrada'
      });
    }

    return res.status(200).json({
      ok: true,
      data: categoria
    });
  } catch (error) {
    console.error('Error al obtener categoría por id:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al consultar la categoría'
    });
  }
}

export async function registrarCategoria(req, res) {
  try {
    const { nombre, descripcion } = req.body ?? {};

    if (typeof nombre !== 'string' || nombre.trim() === '') {
      return res.status(400).json({
        ok: false,
        mensaje: 'El campo nombre es obligatorio y debe ser un texto no vacío'
      });
    }

    const descripcionLimpia =
      typeof descripcion === 'string' && descripcion.trim() !== ''
        ? descripcion.trim().slice(0, 255)
        : null;

    const categoriaCreada = await crearCategoria({
      nombre: nombre.trim().slice(0, 100),
      descripcion: descripcionLimpia
    });

    return res.status(201).json({
      ok: true,
      mensaje: 'Categoría registrada correctamente',
      data: categoriaCreada
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe una categoría con ese nombre'
      });
    }

    console.error('Error al crear categoría:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al crear la categoría'
    });
  }
}

export async function actualizarCategoria(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id de la categoría debe ser un número entero positivo'
      });
    }

    const body = req.body ?? {};
    const campos = {};

    if (body.nombre !== undefined) {
      if (typeof body.nombre !== 'string' || body.nombre.trim() === '') {
        return res.status(400).json({
          ok: false,
          mensaje: 'El campo nombre debe ser un texto no vacío'
        });
      }
      campos.nombre = body.nombre.trim().slice(0, 100);
    }

    if (body.descripcion !== undefined) {
      campos.descripcion =
        body.descripcion === null
          ? null
          : String(body.descripcion).trim().slice(0, 255);
    }

    if (body.activa !== undefined) {
      if (body.activa === 0 || body.activa === 1 || typeof body.activa === 'boolean') {
        campos.activa = body.activa ? 1 : 0;
      } else {
        return res.status(400).json({
          ok: false,
          mensaje: 'El campo activa debe ser 0, 1 o booleano'
        });
      }
    }

    if (Object.keys(campos).length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: 'Envía al menos un campo válido para actualizar la categoría'
      });
    }

    const categoriaActualizada = await actualizarCategoriaPorId(id, campos);
    if (!categoriaActualizada) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Categoría no encontrada'
      });
    }

    return res.status(200).json({
      ok: true,
      mensaje: 'Categoría actualizada correctamente',
      data: categoriaActualizada
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        ok: false,
        mensaje: 'Ya existe una categoría con ese nombre'
      });
    }

    console.error('Error al actualizar categoría:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al actualizar la categoría'
    });
  }
}

export async function eliminarCategoria(req, res) {
  try {
    const id = validarIdEntero(req.params.id);
    if (!id) {
      return res.status(400).json({
        ok: false,
        mensaje: 'El id de la categoría debe ser un número entero positivo'
      });
    }

    const existente = await obtenerCategoriaPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: 'Categoría no encontrada'
      });
    }

    if (!existente.activa) {
      return res.status(200).json({
        ok: true,
        mensaje: 'La categoría ya estaba inactiva'
      });
    }

    await desactivarCategoriaPorId(id);
    return res.status(200).json({
      ok: true,
      mensaje: 'Categoría desactivada correctamente (soft delete)'
    });
  } catch (error) {
    console.error('Error al desactivar categoría:', error.message);
    return res.status(500).json({
      ok: false,
      mensaje: 'Error interno al desactivar la categoría'
    });
  }
}