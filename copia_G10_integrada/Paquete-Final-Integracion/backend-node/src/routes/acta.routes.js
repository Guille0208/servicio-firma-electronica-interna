const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const {
  subirActa,
  obtenerPorAudiencia
} = require('../controllers/acta.controller');


// ==========================================
// CARPETA UPLOADS
// ==========================================

const uploadsDir =
  path.join(
    __dirname,
    '../../uploads'
  );


if (
  !fs.existsSync(
    uploadsDir
  )
) {
  fs.mkdirSync(
    uploadsDir,
    {
      recursive: true
    }
  );
}


// ==========================================
// MULTER
// ==========================================

const storage =
  multer.diskStorage({

    destination: (
      req,
      file,
      cb
    ) => {
      cb(
        null,
        uploadsDir
      );
    },

    filename: (
      req,
      file,
      cb
    ) => {

      const audienciaId =
        req.body.audienciaId ||
        'SIN_ID';

      const unico =
        Date.now() +
        '-' +
        Math.round(
          Math.random() * 1E9
        );

      cb(
        null,
        `ACTA_${audienciaId}_${unico}.pdf`
      );
    }

  });


const upload =
  multer({

    storage,

    fileFilter: (
      req,
      file,
      cb
    ) => {

      if (
        file.mimetype !==
        'application/pdf'
      ) {

        return cb(
          new Error(
            'Solo se permiten archivos PDF.'
          )
        );
      }

      cb(
        null,
        true
      );
    }

  });


// ==========================================
// RUTAS
// ==========================================

router.post(
  '/upload',
  upload.single('archivo'),
  subirActa
);


router.get(
  '/audiencia/:id',
  obtenerPorAudiencia
);


module.exports = router;