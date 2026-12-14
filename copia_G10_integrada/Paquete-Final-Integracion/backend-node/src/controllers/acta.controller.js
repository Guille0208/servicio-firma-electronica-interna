const db = require('../config/db');
const fs = require('fs');
const path = require('path');


// ==========================================
// SUBIR / GUARDAR ACTA
// ==========================================
async function subirActa(req, res) {
  const connection = await db.getConnection();

  try {
    const {
      audienciaId,
      tipoActa,
      numeroActa
    } = req.body;

    if (!audienciaId) {
      return res.status(400).json({
        mensaje: 'audienciaId es obligatorio.'
      });
    }

    if (!tipoActa) {
      return res.status(400).json({
        mensaje: 'tipoActa es obligatorio.'
      });
    }

    if (!numeroActa) {
      return res.status(400).json({
        mensaje: 'numeroActa es obligatorio.'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        mensaje: 'El archivo PDF es obligatorio.'
      });
    }


    await connection.beginTransaction();


    // ======================================
    // 1. VALIDAR AUDIENCIA
    // ======================================

    const [audiencias] = await connection.query(
      `
      SELECT id
      FROM audiencias
      WHERE id = ?
      `,
      [audienciaId]
    );


    if (audiencias.length === 0) {
      await connection.rollback();

      // Eliminar el archivo que Multer alcanzó a guardar
      if (req.file?.path) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (e) {
          console.error(
            'No se pudo eliminar archivo temporal:',
            e
          );
        }
      }

      return res.status(404).json({
        mensaje: 'Audiencia no encontrada.'
      });
    }


    // ======================================
    // 2. CONSTRUIR URL
    // ======================================

    const archivoUrl =
      `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;


    // ======================================
    // 3. BUSCAR ACTA EXISTENTE
    // ======================================

    const [actasExistentes] = await connection.query(
      `
      SELECT
        id,
        archivo_url AS archivoUrl
      FROM actas
      WHERE audiencia_id = ?
      `,
      [audienciaId]
    );


    let actaId;


    // ======================================
    // 4. ACTUALIZAR O CREAR
    // ======================================

    if (actasExistentes.length > 0) {

      const actaAnterior = actasExistentes[0];

      await connection.query(
        `
        UPDATE actas
        SET
          numero_acta = ?,
          tipo_acta = ?,
          archivo_url = ?,
          fecha_generacion = NOW()
        WHERE audiencia_id = ?
        `,
        [
          numeroActa,
          tipoActa,
          archivoUrl,
          audienciaId
        ]
      );

      actaId =
        actaAnterior.id;


      // Borrar PDF anterior solo si pertenecía a nuestro servidor Node
      if (
        actaAnterior.archivoUrl &&
        actaAnterior.archivoUrl.includes(
          '/uploads/'
        )
      ) {
        const nombreAnterior =
          actaAnterior.archivoUrl
            .split('/uploads/')[1];

        if (nombreAnterior) {
          const rutaAnterior =
            path.join(
              __dirname,
              '../../uploads',
              nombreAnterior
            );

          if (
            fs.existsSync(
              rutaAnterior
            )
          ) {
            try {
              fs.unlinkSync(
                rutaAnterior
              );
            } catch (error) {
              console.error(
                'No se pudo eliminar el acta anterior:',
                error
              );
            }
          }
        }
      }

    } else {

      const [resultado] =
        await connection.query(
          `
          INSERT INTO actas
          (
            archivo_url,
            fecha_generacion,
            numero_acta,
            tipo_acta,
            audiencia_id
          )
          VALUES (?, NOW(), ?, ?, ?)
          `,
          [
            archivoUrl,
            numeroActa,
            tipoActa,
            audienciaId
          ]
        );

      actaId =
        resultado.insertId;
    }


    await connection.commit();


    res.json({
      id: actaId,
      audienciaId:
        Number(audienciaId),
      numeroActa,
      tipoActa,
      archivoUrl
    });

  } catch (error) {

    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error(
        'Error haciendo rollback:',
        rollbackError
      );
    }


    // Si algo falló, eliminamos el PDF nuevo
    if (req.file?.path) {
      try {
        if (
          fs.existsSync(
            req.file.path
          )
        ) {
          fs.unlinkSync(
            req.file.path
          );
        }
      } catch (fileError) {
        console.error(
          'No se pudo eliminar el archivo:',
          fileError
        );
      }
    }


    console.error(
      'Error guardando acta:',
      error
    );


    res.status(500).json({
      mensaje:
        error.message ||
        'Error al guardar el acta.'
    });

  } finally {
    connection.release();
  }
}


// ==========================================
// OBTENER ACTA POR AUDIENCIA
// ==========================================
async function obtenerPorAudiencia(req, res) {
  try {
    const { id } = req.params;

    const [filas] = await db.query(
      `
      SELECT
        id,
        audiencia_id AS audienciaId,
        numero_acta AS numeroActa,
        tipo_acta AS tipoActa,
        tipo_resultado AS tipoResultado,
        archivo_url AS archivoUrl,
        fecha_generacion AS fechaGeneracion
      FROM actas
      WHERE audiencia_id = ?
      `,
      [id]
    );


    if (filas.length === 0) {
      return res.status(404).json({
        mensaje:
          'No existe acta para esta audiencia.'
      });
    }


    res.json(
      filas[0]
    );

  } catch (error) {
    console.error(
      'Error obteniendo acta:',
      error
    );

    res.status(500).json({
      mensaje:
        'Error al obtener el acta.'
    });
  }
}


module.exports = {
  subirActa,
  obtenerPorAudiencia
};