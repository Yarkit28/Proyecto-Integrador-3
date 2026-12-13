import { Router } from 'express';
import {
  listarProductos,
  obtenerProducto,
  registrarProducto,
  actualizarProducto,
  eliminarProducto
} from '../controllers/productos.controller.js';

const router = Router();

router.get('/', listarProductos);
router.get('/:id', obtenerProducto);
router.post('/', registrarProducto);
router.patch('/:id', actualizarProducto);
router.put('/:id', actualizarProducto);
router.delete('/:id', eliminarProducto);

export default router;