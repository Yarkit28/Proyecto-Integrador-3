import { Router } from 'express';
import {
  registrarPedido,
  listarPedidos,
  obtenerPedido,
  cambiarEstadoPedido
} from '../controllers/pedidos.controller.js';
import { verificarToken, autorizarRoles } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/', verificarToken, autorizarRoles('admin', 'cliente'), registrarPedido);
router.get('/', verificarToken, autorizarRoles('admin', 'cliente'), listarPedidos);
router.get('/:id', verificarToken, autorizarRoles('admin', 'cliente'), obtenerPedido);
router.patch('/:id/estado', verificarToken, autorizarRoles('admin'), cambiarEstadoPedido);

export default router;