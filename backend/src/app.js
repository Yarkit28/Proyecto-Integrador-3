import express from 'express';
import cors from 'cors';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    ok: true,
    mensaje: 'API de DANSA funcionando correctamente'
  });
});

export default app;