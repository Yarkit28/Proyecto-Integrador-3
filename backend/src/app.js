import express from 'express';
import cors from 'cors';
import productosRoutes from './routes/productos.routes.js';
import categoriasRoutes from './routes/categorias.routes.js';
import pedidosRoutes from './routes/pedidos.routes.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import clientesRoutes from './routes/clientes.routes.js';
import authRoutes from './routes/auth.routes.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    ok: true,
    mensaje: 'API de DANSA funcionando correctamente'
  });
});

app.use('/api/productos', productosRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/api/auth', authRoutes)

app.use(notFoundHandler);
app.use(errorHandler);

export default app;