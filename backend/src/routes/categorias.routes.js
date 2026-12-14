import { Router } from 'express';
import {
  listarCategorias,
  obtenerCategoria,
  registrarCategoria,
  actualizarCategoria,
  eliminarCategoria
} from '../controllers/categorias.controller.js';
import { verificarToken, autorizarRoles } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', listarCategorias);
router.get('/:id', obtenerCategoria);

router.post('/', verificarToken, autorizarRoles('admin'), registrarCategoria);
router.put('/:id', verificarToken, autorizarRoles('admin'), actualizarCategoria);
router.patch('/:id', verificarToken, autorizarRoles('admin'), actualizarCategoria);
router.delete('/:id', verificarToken, autorizarRoles('admin'), eliminarCategoria);

export default router;