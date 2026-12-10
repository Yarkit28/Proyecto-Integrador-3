import express from 'express';
import cors from 'cors';
import productosRoutes from './routes/productos.routes.js';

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

export default app;