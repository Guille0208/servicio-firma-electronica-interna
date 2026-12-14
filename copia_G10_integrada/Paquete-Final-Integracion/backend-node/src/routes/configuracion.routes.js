const express = require('express');

const {
  listarTodo,
  listarPorCategoria,
  guardarConfiguracion,
  actualizarConfiguracion
} = require('../controllers/configuracion.controller');

const router = express.Router();

// ==========================================
// FIRMA DIGITAL DEL DIRECTOR
// ==========================================
const multer = require('multer');

const {
  verificarToken
} = require('../middleware/auth.middleware');

const {
  obtenerFirma,
  guardarFirma,
  eliminarFirma
} = require('../controllers/firma-director.controller');

const uploadFirma = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'image/png' ||
      file.mimetype === 'image/jpeg'
    ) {
      return cb(null, true);
    }

    return cb(
      new Error('Solo se permiten imágenes PNG o JPG.')
    );
  }
});

router.get('/', listarTodo);

router.get(
  '/categoria/:cat',
  listarPorCategoria
);

router.post(
  '/',
  guardarConfiguracion
);

router.put(
  '/:id',
  actualizarConfiguracion
);

// ==========================================
// CONSULTAR FIRMA DEL DIRECTOR
// ==========================================
router.get(
  '/firma-director',
  verificarToken,
  obtenerFirma
);

// ==========================================
// GUARDAR FIRMA DEL DIRECTOR
// ==========================================
router.post(
  '/firma-director',
  verificarToken,
  (req, res, next) => {
    uploadFirma.single('firma')(req, res, (error) => {
      if (error) {
        return res.status(400).json({
          mensaje: error.message || 'Archivo no válido.'
        });
      }

      next();
    });
  },
  guardarFirma
);

// ==========================================
// ELIMINAR FIRMA DEL DIRECTOR
// ==========================================
router.delete(
  '/firma-director',
  verificarToken,
  eliminarFirma
);

module.exports = router;