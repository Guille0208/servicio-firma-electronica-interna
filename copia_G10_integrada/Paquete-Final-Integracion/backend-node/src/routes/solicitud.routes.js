const express = require('express');
const router = express.Router();

const {
  verificarToken
} = require('../middleware/auth.middleware');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const {
  listarSolicitudes,
  obtenerCargaLaboral,
  listarPorConciliador,
  obtenerSolicitudPorId,
  actualizarEstado,
  aprobarLegalidad,
  designarConciliador,
  descargarArchivo,
  registrarSolicitud,
  buscarPorNumero
} = require('../controllers/solicitud.controller');


// ==========================================
// CONFIGURACIÓN DE ARCHIVOS
// ==========================================

const uploadsDir = path.join(
  __dirname,
  '../../uploads'
);

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(
    uploadsDir,
    { recursive: true }
  );
}


const storage = multer.diskStorage({

  destination: function (
    req,
    file,
    cb
  ) {

    cb(
      null,
      uploadsDir
    );

  },

  filename: function (
    req,
    file,
    cb
  ) {

    const extension =
      path.extname(
        file.originalname
      );

    const nombreBase =
      path
        .basename(
          file.originalname,
          extension
        )
        .replace(
          /[^a-zA-Z0-9_-]/g,
          '_'
        );

    const nombreFinal =
      `${Date.now()}_${nombreBase}${extension}`;

    cb(
      null,
      nombreFinal
    );

  }

});


const upload = multer({
  storage
});


// ==========================================
// REGISTRAR SOLICITUD PÚBLICA
// ==========================================

router.post(
  '/',
  upload.fields([
    {
      name: 'dniArchivo',
      maxCount: 1
    },
    {
      name: 'pruebasArchivo',
      maxCount: 1
    },
    {
      name: 'firmaArchivo',
      maxCount: 1
    }
  ]),
  registrarSolicitud
);


// ==========================================
// ESTADÍSTICAS
// ==========================================

router.get(
  '/stats/carga-laboral',
  obtenerCargaLaboral
);


// ==========================================
// LISTADOS
// ==========================================

router.get(
  '/',
  listarSolicitudes
);

// LISTADO PAGINADO PARA EL DIRECTOR
router.get(
  '/paginadas',
  require('../controllers/solicitudes-paginadas.controller')
    .listarSolicitudesPaginadas
);


router.get(
  '/conciliador/:conciliadorId',
  listarPorConciliador
);


// ==========================================
// ARCHIVOS
// ==========================================

router.get(
  '/:id/archivo/:tipo',
  verificarToken,
  (req, res, next) => {
    if (String(req.usuario?.rol || '').toUpperCase() !== 'DIRECTOR') {
      return res.status(403).json({
        mensaje: 'Acceso permitido solo al Director'
      });
    }
    next();
  },
  descargarArchivo
);


// ==========================================
// DETALLE
// ==========================================

router.get(
  '/buscar/:numero',
  buscarPorNumero
);

router.get(
  '/:id',
  obtenerSolicitudPorId
);


// ==========================================
// ESTADO
// ==========================================

router.put(
  '/:id/estado',
  actualizarEstado
);


// ==========================================
// APROBACIÓN LEGAL DEL ABOGADO
// ==========================================

router.put(
  '/:id/aprobar-legalidad',
  verificarToken,
  aprobarLegalidad
);


// ==========================================
// DESIGNACIÓN
// ==========================================

router.post(
  '/:id/designar',
  designarConciliador
);


module.exports = router;