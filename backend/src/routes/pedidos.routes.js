import { Router } from 'express';
import { registrarPedido } from '../controllers/pedidos.controller.js';

const router = Router();

router.post('/', registrarPedido);

export default router;