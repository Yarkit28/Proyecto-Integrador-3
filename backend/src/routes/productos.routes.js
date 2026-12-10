import { Router } from 'express';
import {
  listarProductos,
  obtenerProducto,
  actualizarProducto,
  eliminarProducto
} from '../controllers/productos.controller.js';

const router = Router();

router.get('/', listarProductos);
router.get('/:id', obtenerProducto);
router.patch('/:id', actualizarProducto);
router.put('/:id', actualizarProducto);
router.delete('/:id', eliminarProducto);

export default router;