import { Router } from 'express';
import {
  listarProductos,
  obtenerProducto,
  registrarProducto,
  actualizarProducto,
  eliminarProducto
} from '../controllers/productos.controller.js';
import { verificarToken, autorizarRoles } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', listarProductos);
router.get('/:id', obtenerProducto);

router.post('/', verificarToken, autorizarRoles('admin'), registrarProducto);
router.patch('/:id', verificarToken, autorizarRoles('admin'), actualizarProducto);
router.put('/:id', verificarToken, autorizarRoles('admin'), actualizarProducto);
router.delete('/:id', verificarToken, autorizarRoles('admin'), eliminarProducto);

export default router;