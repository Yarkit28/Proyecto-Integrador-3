import { Router } from 'express';
import {
  registrarPedido,
  listarPedidos,
  obtenerPedido,
  cambiarEstadoPedido
} from '../controllers/pedidos.controller.js';

const router = Router();

router.post('/', registrarPedido);
router.get('/', listarPedidos);
router.get('/:id', obtenerPedido);
router.patch('/:id/estado', cambiarEstadoPedido);

export default router;