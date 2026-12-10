import { Router } from 'express';
import {
  listarCategorias,
  obtenerCategoria,
  registrarCategoria,
  actualizarCategoria,
  eliminarCategoria
} from '../controllers/categorias.controller.js';

const router = Router();

router.get('/', listarCategorias);
router.get('/:id', obtenerCategoria);
router.post('/', registrarCategoria);
router.put('/:id', actualizarCategoria);
router.patch('/:id', actualizarCategoria);
router.delete('/:id', eliminarCategoria);

export default router;