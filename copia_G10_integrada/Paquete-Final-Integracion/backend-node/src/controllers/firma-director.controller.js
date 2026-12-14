
const db = require('../config/db');

// ==========================================
// CONSULTAR FIRMA DEL DIRECTOR
// ==========================================
async function obtenerFirma(req, res) {
  try {
    const [filas] = await db.query(`
      SELECT imagen, tipo_mime
      FROM firma_director
      WHERE id = 1
      LIMIT 1
    `);

    if (filas.length === 0) {
      return res.status(404).json({
        mensaje: 'Todavía no existe una firma registrada.'
      });
    }

    res.setHeader('Content-Type', filas[0].tipo_mime);
    res.setHeader('Cache-Control', 'no-store');

    return res.send(filas[0].imagen);

  } catch (error) {
    console.error('Error consultando firma del Director:', error);

    return res.status(500).json({
      mensaje: 'No se pudo obtener la firma.'
    });
  }
}


// ==========================================
// GUARDAR O REEMPLAZAR FIRMA DEL DIRECTOR
// ==========================================
async function guardarFirma(req, res) {
  try {
    if (!req.usuario || req.usuario.rol !== 'ADMINISTRADOR') {
      return res.status(403).json({
        mensaje: 'Solo el Administrador puede actualizar la firma.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        mensaje: 'Selecciona una imagen PNG o JPG.'
      });
    }

    const tiposPermitidos = [
      'image/png',
      'image/jpeg'
    ];

    if (!tiposPermitidos.includes(req.file.mimetype)) {
      return res.status(400).json({
        mensaje: 'Solo se permiten imágenes PNG o JPG.'
      });
    }

    // Comprobar la firma binaria básica del archivo.
    const imagen = req.file.buffer;

    const esPng =
      imagen.length >= 8 &&
      imagen.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );

    const esJpg =
      imagen.length >= 3 &&
      imagen[0] === 0xff &&
      imagen[1] === 0xd8 &&
      imagen[2] === 0xff;

    if (
      (req.file.mimetype === 'image/png' && !esPng) ||
      (req.file.mimetype === 'image/jpeg' && !esJpg)
    ) {
      return res.status(400).json({
        mensaje: 'El contenido del archivo no corresponde a una imagen válida.'
      });
    }

    await db.query(`
      INSERT INTO firma_director
        (id, imagen, tipo_mime, nombre_archivo)
      VALUES (1, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        imagen = VALUES(imagen),
        tipo_mime = VALUES(tipo_mime),
        nombre_archivo = VALUES(nombre_archivo),
        fecha_actualizacion = CURRENT_TIMESTAMP
    `, [
      imagen,
      req.file.mimetype,
      req.file.originalname
    ]);

    return res.json({
      mensaje: 'Firma del Director guardada correctamente.'
    });

  } catch (error) {
    console.error('Error guardando firma del Director:', error);

    return res.status(500).json({
      mensaje: 'No se pudo guardar la firma.'
    });
  }
}

// ==========================================
// ELIMINAR FIRMA DEL DIRECTOR
// ==========================================
async function eliminarFirma(req, res) {
  try {
    // Solo el Administrador puede eliminarla.
    if (
      !req.usuario ||
      req.usuario.rol !== 'ADMINISTRADOR'
    ) {
      return res.status(403).json({
        mensaje: 'Solo el Administrador puede eliminar la firma.'
      });
    }

    const [resultado] = await db.query(`
      DELETE FROM firma_director
      WHERE id = 1
    `);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: 'No existe una firma guardada para eliminar.'
      });
    }

    return res.json({
      mensaje: 'Firma del Director eliminada correctamente.'
    });

  } catch (error) {
    console.error('Error eliminando firma del Director:', error);

    return res.status(500).json({
      mensaje: 'No se pudo eliminar la firma.'
    });
  }
}

module.exports = {
  obtenerFirma,
  guardarFirma,
  eliminarFirma
};
