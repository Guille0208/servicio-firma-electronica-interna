const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const db = require('./config/db');

const authRoutes = require('./routes/auth.routes');
// INTEGRACION: API DESACTIVADA - const usuarioRoutes = require('./routes/usuario.routes');
const solicitudRoutes = require('./routes/solicitud.routes');
const p6IntegracionRoutes = require('./routes/p6-integracion.routes'); // P6 añadido
// INTEGRACION: API DESACTIVADA - const auditoriaRoutes = require('./routes/auditoria.routes');
// INTEGRACION: API DESACTIVADA - const configuracionRoutes = require('./routes/configuracion.routes');
// INTEGRACION: API DESACTIVADA - const audienciaRoutes = require('./routes/audiencia.routes');
// INTEGRACION: API DESACTIVADA - const actaRoutes = require('./routes/acta.routes');

const app = express();


const origenesPermitidos = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://10.246.204.76:3000',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: origenesPermitidos
}));

app.use(express.json());

// INTEGRACION: acceso publico a /uploads desactivado.
app.use('/api/auth', authRoutes);
// INTEGRACION: API DESACTIVADA - app.use('/api/usuarios-sistema', usuarioRoutes);
app.use('/api/solicitudes', solicitudRoutes);
app.use('/api/solicitudes', p6IntegracionRoutes); // JWT + rol DIRECTOR
// INTEGRACION: API DESACTIVADA - app.use('/api/auditoria', auditoriaRoutes);
// INTEGRACION: API DESACTIVADA - app.use('/api/configuracion', configuracionRoutes);


// INTEGRACION: API /api/actas desactivada
// INTEGRACION: API /api/audiencias desactivada

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');

    res.json({
      status: 'ok',
      message: 'Backend Node conectado correctamente a MySQL'
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: 'error',
      message: 'No se pudo conectar con MySQL'
    });
  }
});

const PORT = process.env.PORT || 3010;
// En el laboratorio la API de conciliación se consume en la misma máquina.
// No exponer el login de demostración fuera de localhost.
const HOST = process.env.HOST || '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`Servidor ejecutándose en el puerto ${PORT}`);
});