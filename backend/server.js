import 'dotenv/config';
import app from './src/app.js';
import { verificarConexionDB } from './src/config/db.js';

const PORT = process.env.PORT || 3000;

async function iniciarServidor() {
  try {
    await verificarConexionDB();
    console.log('Conexión a MySQL establecida');

    app.listen(PORT, () => {
      console.log(`Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error al conectar con MySQL:', error.message);
    process.exit(1);
  }
}

iniciarServidor();
