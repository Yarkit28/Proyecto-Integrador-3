import { Router } from 'express';
import {
  listarClientes,
  obtenerCliente,
  registrarCliente
} from '../controllers/clientes.controller.js';
import { verificarToken, autorizarRoles } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', verificarToken, autorizarRoles('admin'), listarClientes);
router.get('/:id', verificarToken, autorizarRoles('admin', 'cliente'), obtenerCliente);
router.post('/', registrarCliente);

export default router;