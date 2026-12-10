import { obtenerCategoriasActivas } from '../models/categorias.model.js';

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