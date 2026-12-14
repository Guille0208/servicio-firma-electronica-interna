const db = require('../config/db');
const path = require('path');
const fs = require('fs');
async function listarSolicitudes(req, res) {
  try {

    const [solicitudes] = await db.query(`
      SELECT
        s.id,
        s.numero_expediente AS numeroExpediente,
        s.estado,

        DATE_FORMAT(
          s.fecha_presentacion,
          '%Y-%m-%dT%H:%i:%s.%f'
        ) AS fechaPresentacion,

        s.materia_conciliable AS materiaConciliable,
        s.sub_materia AS subMateria,

        DATE_FORMAT(
          a.fecha_audiencia,
          '%Y-%m-%d'
        ) AS fechaAudiencia,

        a.resultado_tipo AS resultadoTipo,

        CONCAT(
          COALESCE(sol.nombres, ''),
          ' ',
          COALESCE(sol.apellidos, '')
        ) AS solicitanteNombre,

        sol.dni AS solicitanteDni,

        CONCAT(
          COALESCE(apo.nombres, ''),
          ' ',
          COALESCE(apo.apellidos, '')
        ) AS apoderadoNombre,

        apo.dni AS apoderadoDni,

        CONCAT(
          COALESCE(inv.nombres, ''),
          ' ',
          COALESCE(inv.apellidos, '')
        ) AS invitadoNombre,

        inv.dni AS invitadoDni,

        s.conciliador_id AS conciliadorId,

        conc.nombre_completo AS conciliadorNombre

      FROM solicitudes s

      LEFT JOIN audiencias a
        ON a.solicitud_id = s.id

      LEFT JOIN personas sol
        ON sol.id = s.solicitante_id

      LEFT JOIN personas apo
        ON apo.id = s.apoderado_id

      LEFT JOIN personas inv
        ON inv.id = s.invitado_id

      LEFT JOIN usuarios_sistema conc
        ON conc.id = s.conciliador_id

      ORDER BY s.id ASC
    `);


    // Si no existe apoderado, evitar devolver solamente un espacio
    solicitudes.forEach(s => {

      if (
        !s.apoderadoNombre ||
        !s.apoderadoNombre.trim()
      ) {

        s.apoderadoNombre = null;

      }

    });


    res.json(solicitudes);

  }

  catch (error) {

    console.error(
      'Error listando solicitudes:',
      error
    );


    res.status(500).json({
      mensaje:
        'Error al obtener solicitudes'
    });

  }
}
async function obtenerCargaLaboral(req, res) {
  try {
    const [resultados] = await db.query(`
      SELECT
        conciliador_id,
        COUNT(*) AS cantidad
      FROM solicitudes
      WHERE conciliador_id IS NOT NULL
        AND estado NOT IN (
          'FINALIZADA',
          'CONCLUIDO_SIN_ACUERDO',
          'CONCILIADA'
        )
      GROUP BY conciliador_id
    `);

    const stats = {};

    resultados.forEach(row => {
      stats[row.conciliador_id] = Number(row.cantidad);
    });

    res.json(stats);

  } catch (error) {
    console.error('Error obteniendo carga laboral:', error);

    res.status(500).json({
      mensaje: 'Error al obtener carga laboral'
    });
  }
}
// ==============================
// LISTAR SOLICITUDES POR CONCILIADOR
// ==============================
async function listarPorConciliador(req, res) {
  try {

    const {
      conciliadorId
    } = req.params;


    const [solicitudes] =
      await db.query(`
        SELECT
          s.id,
          s.numero_expediente AS numeroExpediente,
          s.estado,
          s.materia_conciliable AS materiaConciliable,
          s.sub_materia AS subMateria,

          DATE_FORMAT(
            s.fecha_presentacion,
            '%Y-%m-%dT%H:%i:%s'
          ) AS fechaPresentacion,

          sol.id AS solicitanteId,
          sol.dni AS solicitanteDni,
          sol.nombres AS solicitanteNombres,
          sol.apellidos AS solicitanteApellidos,
          sol.telefono AS solicitanteTelefono,
          sol.domicilio AS solicitanteDomicilio,
          sol.correo_electronico AS solicitanteCorreo

        FROM solicitudes s

        LEFT JOIN personas sol
          ON sol.id = s.solicitante_id

        WHERE s.conciliador_id = ?

        ORDER BY s.fecha_presentacion DESC, s.id DESC
      `, [
        conciliadorId
      ]);


    const respuesta =
      solicitudes.map(
        solicitud => ({

          id:
            solicitud.id,

          numeroExpediente:
            solicitud.numeroExpediente,

          estado:
            solicitud.estado,

          materiaConciliable:
            solicitud.materiaConciliable,

          subMateria:
            solicitud.subMateria,

          fechaPresentacion:
            solicitud.fechaPresentacion,

          solicitante:
            solicitud.solicitanteId
              ? {
                  id:
                    solicitud.solicitanteId,

                  dni:
                    solicitud.solicitanteDni,

                  nombres:
                    solicitud.solicitanteNombres,

                  apellidos:
                    solicitud.solicitanteApellidos,

                  telefono:
                    solicitud.solicitanteTelefono,

                  domicilio:
                    solicitud.solicitanteDomicilio,

                  correoElectronico:
                    solicitud.solicitanteCorreo
                }
              : null

        })
      );


    res.json(
      respuesta
    );

  }

  catch (error) {

    console.error(
      'Error listando solicitudes por conciliador:',
      error
    );


    res.status(500).json({
      mensaje:
        'Error al obtener los expedientes del conciliador'
    });

  }
}
// ==============================
// OBTENER SOLICITUD POR ID
// ==============================
async function obtenerSolicitudPorId(req, res) {
  try {
    const { id } = req.params;

    const [rows] = await db.query(`
      SELECT
        s.id,
        s.numero_expediente AS numeroExpediente,
        s.estado,
        s.materia_conciliable AS materiaConciliable,
        s.sub_materia AS subMateria,
        s.hechos,
        s.pretension,
        s.observacion,
        s.otras_personas_alimentario AS otrasPersonasAlimentario,
        s.modalidad,

        DATE_FORMAT(
          s.fecha_presentacion,
          '%Y-%m-%dT%H:%i:%s'
        ) AS fechaPresentacion,

        s.dni_archivo_url AS dniArchivoUrl,
        s.pruebas_archivo_url AS pruebasArchivoUrl,
        s.firma_archivo_url AS firmaArchivoUrl,

        s.solicitante_id AS solicitanteId,
        s.invitado_id AS invitadoId,
        s.apoderado_id AS apoderadoId,
        s.conciliador_id AS conciliadorId,
        s.notificador_id AS notificadorId,
        s.secretario_id AS secretarioId

      FROM solicitudes s
      WHERE s.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        mensaje: 'Solicitud no encontrada'
      });
    }

    const expediente = rows[0];

    // PERSONAS
    async function obtenerPersona(personaId) {
      if (!personaId) return null;

      const [personas] = await db.query(`
        SELECT
          id,
          dni,
          nombres,
          apellidos,
          domicilio,
          telefono,
          correo_electronico AS correoElectronico
        FROM personas
        WHERE id = ?
      `, [personaId]);

      return personas[0] || null;
    }

    expediente.solicitante =
      await obtenerPersona(expediente.solicitanteId);

    expediente.invitado =
      await obtenerPersona(expediente.invitadoId);

    expediente.apoderado =
      await obtenerPersona(expediente.apoderadoId);


    // USUARIOS DEL SISTEMA
    async function obtenerUsuario(usuarioId) {
      if (!usuarioId) return null;

      const [usuarios] = await db.query(`
        SELECT
          id,
          nombre_completo AS nombreCompleto,
          dni,
          telefono,
          direccion,
          correo_electronico AS correoElectronico,
          estado,
          nro_registro AS nroRegistro,
          nro_especializacion AS nroEspecializacion,
          nro_colegiatura AS nroColegiatura
        FROM usuarios_sistema
        WHERE id = ?
      `, [usuarioId]);

      return usuarios[0] || null;
    }

    expediente.conciliador =
      await obtenerUsuario(expediente.conciliadorId);

    expediente.notificador =
      await obtenerUsuario(expediente.notificadorId);

    expediente.secretario =
      await obtenerUsuario(expediente.secretarioId);


    // AUDIENCIA
    const [audiencias] = await db.query(`
      SELECT
        id,
        solicitud_id AS solicitudId,

        DATE_FORMAT(
          fecha_audiencia,
          '%Y-%m-%d'
        ) AS fechaAudiencia,

        TIME_FORMAT(
          hora_audiencia,
          '%H:%i:%s'
        ) AS horaAudiencia,

        lugar,
        asistencia_solicitante AS asistenciaSolicitante,
        asistencia_invitado AS asistenciaInvitado,
        resultado_tipo AS resultadoTipo,
        resultado_detalle AS resultadoDetalle,
        abogado_verificador_id AS abogadoVerificadorId

      FROM audiencias
      WHERE solicitud_id = ?
      ORDER BY id ASC
    `, [id]);

    expediente.audiencias = audiencias;

    // Compatibilidad con el HTML antiguo:
    // usamos la última audiencia registrada
    expediente.audiencia =
      audiencias.length > 0
        ? audiencias[audiencias.length - 1]
        : null;


    // Quitamos IDs auxiliares
    delete expediente.solicitanteId;
    delete expediente.invitadoId;
    delete expediente.apoderadoId;
    delete expediente.conciliadorId;
    delete expediente.notificadorId;
    delete expediente.secretarioId;

    res.json(expediente);

  } catch (error) {
    console.error(
      'Error obteniendo detalle de solicitud:',
      error
    );

    res.status(500).json({
      mensaje: 'Error al obtener la solicitud'
    });
  }
}


// ==============================
// ACTUALIZAR ESTADO
// ==============================
async function actualizarEstado(req, res) {
  try {
    const { id } = req.params;

    const {
      estado,
      observacion
    } = req.body;

    // La finalización requiere aprobación legal.
    // Se realizará mediante una ruta protegida.
    if (estado === 'FINALIZADA') {
      return res.status(403).json({
        mensaje:
          'La finalización del expediente requiere aprobación legal del Abogado.'
      });
    }

    const [resultado] = await db.query(`
      UPDATE solicitudes
      SET
        estado = ?,
        observacion = ?
      WHERE id = ?
    `, [
      estado,
      observacion || null,
      id
    ]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: 'Solicitud no encontrada'
      });
    }

    res.json({
      mensaje: 'Estado actualizado correctamente',
      estado,
      observacion: observacion || null
    });

  } catch (error) {
    console.error(
      'Error actualizando estado:',
      error
    );

    res.status(500).json({
      mensaje: 'Error al actualizar el estado'
    });
  }
}


// ==============================
// DESIGNAR CONCILIADOR
// ==============================
async function designarConciliador(req, res) {
  try {
    const { id } = req.params;

    const {
      conciliadorId
    } = req.body;

    if (!conciliadorId) {
      return res.status(400).json({
        mensaje: 'Debe seleccionar un conciliador'
      });
    }

    const [resultado] = await db.query(`
      UPDATE solicitudes
      SET
        conciliador_id = ?,
        estado = 'ASIGNADO'
      WHERE id = ?
    `, [
      conciliadorId,
      id
    ]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: 'Solicitud no encontrada'
      });
    }

    res.json({
      mensaje: 'Conciliador asignado correctamente',
      conciliadorId,
      estado: 'ASIGNADO'
    });

  } catch (error) {
    console.error(
      'Error designando conciliador:',
      error
    );

    res.status(500).json({
      mensaje: 'Error al designar conciliador'
    });
  }
}
// ==============================
// DESCARGAR ARCHIVO
// ==============================
async function descargarArchivo(req, res) {
  try {
    const { id, tipo } = req.params;

    const camposPermitidos = {
      dni: 'dni_archivo_url',
      pruebas: 'pruebas_archivo_url',
      firma: 'firma_archivo_url'
    };

    const campo = camposPermitidos[tipo];

    if (!campo) {
      return res.status(400).json({
        mensaje: 'Tipo de archivo no válido'
      });
    }

    const [rows] = await db.query(`
      SELECT
        numero_expediente,
        ${campo} AS archivo
      FROM solicitudes
      WHERE id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        mensaje: 'Solicitud no encontrada'
      });
    }

    const archivo = rows[0].archivo;

    if (!archivo) {
      return res.status(404).json({
        mensaje: 'No existe archivo registrado'
      });
    }

    /*
      IMPORTANTE:
      Aquí apuntamos al uploads del backend ORIGINAL,
      porque allí están actualmente los archivos físicos.
    */

    // Archivos nuevos generados por Node
const uploadsNode =
  path.resolve(
    __dirname,
    '../../uploads'
  );


// Buscar archivos exclusivamente en el backend de integracion
let rutaArchivo = path.join(uploadsNode, archivo);


if (!fs.existsSync(rutaArchivo)) {
      console.error(
        'Archivo no encontrado:',
        rutaArchivo
      );

      return res.status(404).json({
        mensaje: 'El archivo físico no existe'
      });
    }

    res.download(
      rutaArchivo,
      archivo
    );

  } catch (error) {
    console.error(
      'Error descargando archivo:',
      error
    );

    res.status(500).json({
      mensaje: 'Error al descargar archivo'
    });
  }
}
// ==============================================
// REGISTRAR NUEVA SOLICITUD
// ==============================================
// ACTIVIDAD 25: eliminar archivos de solicitudes rechazadas.
function limpiarArchivosSolicitud(req) {
  const archivos = Object.values(req.files || {}).flat();

  for (const archivo of archivos) {
    if (!archivo.path) continue;

    try {
      fs.unlinkSync(archivo.path);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error(
          'No se pudo limpiar archivo temporal:',
          error
        );
      }
    }
  }
}
async function registrarSolicitud(req, res) {

  // ACTIVIDAD 25:
  // La conexión se abrirá después de validar los datos.
  let connection = null;
  let bloqueoExpediente = false;
const nombreBloqueoExpediente = 'esperanza_viva_numero_expediente';
  const archivosGuardados = [];
  // ACTIVIDAD 25: identificar una transacción confirmada.
let registroConfirmado = false;
  try {

    // ==========================================
    // VALIDAR JSON
    // ==========================================

    if (!req.body.solicitud) {
        limpiarArchivosSolicitud(req);

      return res.status(400).json({
        mensaje:
          'No se recibieron los datos de la solicitud'
      });

    }


    let datos;

    try {

      datos =
        JSON.parse(
          req.body.solicitud
        );

    }

    catch (error) {
        limpiarArchivosSolicitud(req);

      return res.status(400).json({
        mensaje:
          'Los datos de la solicitud no son válidos'
      });

    }


    const solicitante =
      datos.solicitante || {};

    const invitado =
      datos.invitado || {};

    const apoderado =
      datos.apoderado || {};


    // ==========================================
    // VALIDAR ARCHIVOS OBLIGATORIOS
    // ==========================================

    const dniArchivo =
      req.files?.dniArchivo?.[0]
      || null;


    const pruebasArchivo =
      req.files?.pruebasArchivo?.[0]
      || null;


    const firmaArchivo =
      req.files?.firmaArchivo?.[0]
      || null;


    if (dniArchivo) {
      archivosGuardados.push(
        dniArchivo.path
      );
    }


    if (pruebasArchivo) {
      archivosGuardados.push(
        pruebasArchivo.path
      );
    }


    if (firmaArchivo) {
      archivosGuardados.push(
        firmaArchivo.path
      );
    }


    if (!dniArchivo) {
       limpiarArchivosSolicitud(req);
      return res.status(400).json({
        mensaje:
          'El archivo del DNI es obligatorio'
      });

    }


    if (!firmaArchivo) {
        limpiarArchivosSolicitud(req);


      return res.status(400).json({
        mensaje:
          'La solicitud firmada es obligatoria'
      });

    }


    // ==========================================
    // VALIDACIONES MÍNIMAS
    // ==========================================

    if (
      !solicitante.nombres ||
      !solicitante.apellidos ||
      !solicitante.dni
    ) {
      limpiarArchivosSolicitud(req);
      return res.status(400).json({
        mensaje:
          'Los datos del solicitante están incompletos'
      });

    }


    if (
      !invitado.nombres ||
      !invitado.apellidos
    ) {
        limpiarArchivosSolicitud(req);

      return res.status(400).json({
        mensaje:
          'Los datos del invitado están incompletos'
      });

    }


    if (
      !datos.materiaConciliable ||
      !datos.subMateria ||
      !datos.hechos ||
      !datos.pretension
    ) {
      limpiarArchivosSolicitud(req);
      return res.status(400).json({
        mensaje:
          'La descripción del conflicto está incompleta'
      });

    }


        // Abrir la conexión solo cuando las validaciones
    // iniciales hayan terminado correctamente.
    // ACTIVIDAD 25: validar la clave única del envío.
const claveIdempotencia =
  String(req.body.claveIdempotencia || '').trim();

const formatoUUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

if (!formatoUUID.test(claveIdempotencia)) {
  limpiarArchivosSolicitud(req);

  return res.status(400).json({
    mensaje: 'La clave de registro de la solicitud no es válida.'
  });
}
    connection = await db.getConnection();

    await connection.beginTransaction();


    // ==========================================
    // INSERTAR SOLICITANTE
    // ==========================================

    const [resultadoSolicitante] =
      await connection.query(`
        INSERT INTO personas
        (
          nombres,
          apellidos,
          dni,
          domicilio,
          telefono,
          correo_electronico
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `, [

        solicitante.nombres,
        solicitante.apellidos,
        solicitante.dni,
        solicitante.domicilio || null,
        solicitante.telefono || null,
        solicitante.correoElectronico || null

      ]);


    const solicitanteId =
      resultadoSolicitante.insertId;


    // ==========================================
    // INSERTAR INVITADO
    // ==========================================

    const [resultadoInvitado] =
      await connection.query(`
        INSERT INTO personas
        (
          nombres,
          apellidos,
          dni,
          domicilio,
          telefono,
          correo_electronico
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `, [

        invitado.nombres,
        invitado.apellidos,
        invitado.dni || null,
        invitado.domicilio || null,
        invitado.telefono || null,
        invitado.correoElectronico || null

      ]);


    const invitadoId =
      resultadoInvitado.insertId;


    // ==========================================
    // INSERTAR APODERADO SI EXISTE
    // ==========================================

    let apoderadoId =
      null;


    const existeApoderado =
      Boolean(
        apoderado.nombres ||
        apoderado.apellidos
      );


    if (existeApoderado) {

      const [resultadoApoderado] =
        await connection.query(`
          INSERT INTO personas
          (
            nombres,
            apellidos,
            dni,
            domicilio,
            telefono,
            correo_electronico
          )
          VALUES (?, ?, ?, ?, ?, ?)
        `, [

          apoderado.nombres || null,
          apoderado.apellidos || null,
          apoderado.dni || null,
          apoderado.domicilio || null,
          apoderado.telefono || null,
          apoderado.correoElectronico || null

        ]);


      apoderadoId =
        resultadoApoderado.insertId;

    }


    // ==========================================
    // GENERAR NÚMERO DE EXPEDIENTE
    // ==========================================

    const anio =
      new Date().getFullYear();


    const prefijo =
      `EXP-${anio}-`;

    // ACTIVIDAD 25: sincronizar la numeración de expedientes.
// Solo una solicitud puede calcular y guardar
// el siguiente número a la vez.

const [resultadoBloqueo] = await connection.query(
  'SELECT GET_LOCK(?, 10) AS adquirido',
  [nombreBloqueoExpediente]
);

if (Number(resultadoBloqueo[0].adquirido) !== 1) {
  throw new Error(
    'No se pudo obtener el bloqueo para generar el expediente'
  );
}

bloqueoExpediente = true;
// ACTIVIDAD 25: detectar solicitudes ya registradas.
// FOR UPDATE permite consultar los datos confirmados
// incluso si hubo otro registro concurrente.

const [solicitudesExistentes] = await connection.query(
  `SELECT numero_expediente
   FROM solicitudes
   WHERE clave_idempotencia = ?
   LIMIT 1
   FOR UPDATE`,
  [claveIdempotencia]
);

if (solicitudesExistentes.length > 0) {

  const expedienteExistente =
    solicitudesExistentes[0].numero_expediente;

  // Deshacer los registros auxiliares de este reintento.
  await connection.rollback();

  // Eliminar los archivos recién cargados en el reintento.
  limpiarArchivosSolicitud(req);

  return res.status(200).json({
    mensaje: 'Esta solicitud ya estaba registrada.',
    numeroExpediente: expedienteExistente
  });
}
    const [ultimoNumero] =
      await connection.query(`
        SELECT
          MAX(
            CAST(
              SUBSTRING_INDEX(
                numero_expediente,
                '-',
                -1
              )
              AS UNSIGNED
            )
          ) AS ultimo
        FROM solicitudes
        WHERE numero_expediente LIKE ?
      `, [
        `${prefijo}%`
      ]);


    const siguiente =
      Number(
        ultimoNumero[0]?.ultimo || 0
      ) + 1;


    const numeroExpediente =
      `${prefijo}${String(
        siguiente
      ).padStart(6, '0')}`;


    // ==========================================
    // INSERTAR SOLICITUD
    // ==========================================

    const [resultadoSolicitud] =
      await connection.query(`
        INSERT INTO solicitudes
        (
          numero_expediente,
          estado,
          materia_conciliable,
          sub_materia,
          fecha_presentacion,
          hechos,
          pretension,
          otras_personas_alimentario,
          modalidad,

          solicitante_id,
          invitado_id,
          apoderado_id,

          dni_archivo_url,
          pruebas_archivo_url,
          firma_archivo_url,
          clave_idempotencia
        )
        VALUES
        (
          ?,
          'PENDIENTE',
          ?,
          ?,
          NOW(),
          ?,
          ?,
          ?,
          ?,

          ?,
          ?,
          ?,

          ?,
          ?,
          ?,
          ?
        )
      `, [

        numeroExpediente,

        datos.materiaConciliable,
        datos.subMateria,

        datos.hechos,
        datos.pretension,

        datos.otrasPersonasAlimentario
          || null,

        datos.modalidad
          || 'Presencial',

        solicitanteId,
        invitadoId,
        apoderadoId,

        dniArchivo.filename,

        pruebasArchivo
          ? pruebasArchivo.filename
          : null,

        firmaArchivo.filename,

        claveIdempotencia

      ]);


    await connection.commit();
    registroConfirmado = true;

    // ==========================================
    // RESPUESTA
    // ==========================================

    res.status(201).json({

      mensaje:
        'Solicitud registrada correctamente',

      id:
        resultadoSolicitud.insertId,

      numeroExpediente,

      estado:
        'PENDIENTE'

    });

  }

  catch (error) {

    try {

if (connection && !registroConfirmado) {
  await connection.rollback();
}

    }
    catch (rollbackError) {

      console.error(
        'Error realizando rollback:',
        rollbackError
      );

    }


    // Si falló la BD, eliminamos los archivos
    // que Multer alcanzó a guardar.

// ACTIVIDAD 25:
// Eliminar los archivos subidos por Multer
// cuando falla el registro de la solicitud.

if (!registroConfirmado) {
  limpiarArchivosSolicitud(req);
}


    console.error(
      'Error registrando solicitud:',
      error
    );


    res.status(500).json({

      mensaje:
        'Error al registrar la solicitud',

      detalle:
        error.message

    });

  }

finally {

  if (connection) {

    if (bloqueoExpediente) {
      try {
        await connection.query(
          'SELECT RELEASE_LOCK(?) AS liberado',
          [nombreBloqueoExpediente]
        );
      } catch (error) {
        console.error(
          'Error liberando bloqueo de expediente:',
          error
        );
      }
    }

    connection.release();
  }

}

}

// ==============================================
// BUSCAR SOLICITUD POR NÚMERO DE EXPEDIENTE
// ==============================================

async function buscarPorNumero(req, res) {
  try {

    const {
      numero
    } = req.params;


    if (!numero) {

      return res.status(400).json({
        mensaje:
          'Debe indicar un número de expediente'
      });

    }


    const [rows] =
      await db.query(`
        SELECT id
        FROM solicitudes
        WHERE numero_expediente = ?
        LIMIT 1
      `, [
        numero.trim()
      ]);


    if (rows.length === 0) {

      return res.status(404).json({
        mensaje:
          'Expediente no encontrado'
      });

    }


    /*
      Ya tenemos obtenerSolicitudPorId()
      funcionando y devuelve:

      - solicitante
      - invitado
      - apoderado
      - conciliador
      - notificador
      - secretario
      - audiencias
      - archivos
      - estado
      - materia
      - modalidad
      etc.

      Reutilizamos esa misma función.
    */

    req.params.id =
      rows[0].id;


    return obtenerSolicitudPorId(
      req,
      res
    );

  }

  catch (error) {

    console.error(
      'Error buscando expediente:',
      error
    );


    res.status(500).json({
      mensaje:
        'Error al buscar el expediente'
    });

  }
}

// ==========================================
// APROBACIÓN LEGAL DEL ABOGADO
// ==========================================
async function aprobarLegalidad(req, res) {
  try {
    const { id } = req.params;

    // El token debe estar validado previamente
    // por el middleware de autenticación.
    if (!req.usuario || req.usuario.rol !== 'ABOGADO') {
      return res.status(403).json({
        mensaje: 'Solo un Abogado autorizado puede aprobar legalmente el expediente.'
      });
    }

    // Solo puede finalizar un expediente pendiente de firma.
    const [resultado] = await db.query(`
      UPDATE solicitudes
      SET
        estado = 'FINALIZADA',
        observacion = 'Aprobado legalmente'
      WHERE id = ?
        AND estado = 'PENDIENTE_FIRMA'
        AND EXISTS (
          SELECT 1
          FROM audiencias a
          INNER JOIN actas ac
            ON ac.audiencia_id = a.id
          WHERE a.solicitud_id = solicitudes.id
            AND ac.archivo_url IS NOT NULL
            AND TRIM(ac.archivo_url) <> ''
        )
    `, [id]);

    if (resultado.affectedRows === 0) {
      return res.status(409).json({
        mensaje: 'No se pudo aprobar. El expediente no existe o no está pendiente de firma.'
      });
    }

    return res.json({
      mensaje: 'Expediente aprobado legalmente',
      estado: 'FINALIZADA'
    });

  } catch (error) {
    console.error('Error aprobando legalidad:', error);

    return res.status(500).json({
      mensaje: 'Error al aprobar legalmente el expediente'
    });
  }
}

module.exports = {  listarSolicitudes,
  obtenerCargaLaboral,
  listarPorConciliador,
  obtenerSolicitudPorId,
  actualizarEstado,
  aprobarLegalidad,
  designarConciliador,
  descargarArchivo,
  registrarSolicitud,
  buscarPorNumero
};