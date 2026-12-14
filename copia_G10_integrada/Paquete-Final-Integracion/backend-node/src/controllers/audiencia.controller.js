const db = require('../config/db');


// ==========================================
// PROGRAMAR AUDIENCIA
// ==========================================
async function programarAudiencia(req, res) {

  const connection =
    await db.getConnection();

  try {

    const {
      solicitud,
      fechaAudiencia,
      horaAudiencia,
      lugar
    } = req.body;


    // ======================================
    // VALIDACIONES BÁSICAS
    // ======================================

    if (
      !solicitud ||
      !solicitud.id
    ) {

      return res.status(400).json({
        mensaje:
          'Error: La solicitud vinculada es nula.'
      });

    }


    if (
      !fechaAudiencia ||
      !horaAudiencia ||
      !lugar
    ) {

      return res.status(400).json({
        mensaje:
          'Fecha, hora y lugar son obligatorios.'
      });

    }


    const notificadorId =
      solicitud.notificador?.id;


    if (!notificadorId) {

      return res.status(400).json({
        mensaje:
          'Debe seleccionar un notificador.'
      });

    }


    await connection.beginTransaction();


    // ======================================
    // 1. OBTENER SOLICITUD REAL
    // ======================================

    const [solicitudes] =
      await connection.query(
        `
          SELECT
            id,
            numero_expediente AS numeroExpediente,
            estado,
            conciliador_id AS conciliadorId,
            notificador_id AS notificadorId
          FROM solicitudes
          WHERE id = ?
          FOR UPDATE
        `,
        [
          solicitud.id
        ]
      );


    if (
      solicitudes.length === 0
    ) {

      await connection.rollback();

      return res.status(404).json({
        mensaje:
          'Solicitud no encontrada en la base de datos.'
      });

    }


    const solicitudDb =
      solicitudes[0];


    // ======================================
    // 2. EVITAR DUPLICIDAD
    // ======================================

    if (
      solicitudDb.estado ===
      'PROGRAMADO'
    ) {

      await connection.rollback();

      return res.status(409).json({
        mensaje:
          'ERROR: Este expediente ya cuenta con una audiencia programada.'
      });

    }


    // ======================================
    // 3. VALIDAR NOTIFICADOR
    // ======================================

    const [notificadores] =
      await connection.query(
        `
          SELECT id
          FROM usuarios_sistema
          WHERE id = ?
        `,
        [
          notificadorId
        ]
      );


    if (
      notificadores.length === 0
    ) {

      await connection.rollback();

      return res.status(404).json({
        mensaje:
          'Notificador no encontrado.'
      });

    }


    // ======================================
    // 4. VALIDAR CRUCE DE AGENDA
    //
    // Igual que Spring:
    // mismo conciliador O mismo lugar
    // en la misma fecha y hora.
    // ======================================

    if (
      solicitudDb.conciliadorId
    ) {

      const [cruces] =
        await connection.query(
          `
            SELECT
              COUNT(*) AS cantidad

            FROM audiencias a

            INNER JOIN solicitudes s
              ON s.id = a.solicitud_id

            WHERE
              a.fecha_audiencia = ?
              AND a.hora_audiencia = ?

              AND (
                s.conciliador_id = ?
                OR a.lugar = ?
              )
          `,
          [
            fechaAudiencia,
            horaAudiencia,
            solicitudDb.conciliadorId,
            lugar
          ]
        );


      if (
        Number(
          cruces[0].cantidad
        ) > 0
      ) {

        await connection.rollback();

        return res.status(409).json({
          mensaje:
            `⚠️ CONFLICTO DE AGENDA: El Conciliador o la Sala (${lugar}) ya están ocupados en esa fecha y hora.`
        });

      }

    }


    // ======================================
    // 5. ACTUALIZAR SOLICITUD
    // ======================================

    await connection.query(
      `
        UPDATE solicitudes

        SET
          estado = 'PROGRAMADO',
          notificador_id = ?

        WHERE id = ?
      `,
      [
        notificadorId,
        solicitud.id
      ]
    );


    // ======================================
    // 6. INSERTAR AUDIENCIA
    // ======================================

    const [resultado] =
      await connection.query(
        `
          INSERT INTO audiencias
          (
            solicitud_id,
            fecha_audiencia,
            hora_audiencia,
            lugar
          )

          VALUES (?, ?, ?, ?)
        `,
        [
          solicitud.id,
          fechaAudiencia,
          horaAudiencia,
          lugar
        ]
      );


    // ======================================
    // 7. CONFIRMAR TRANSACCIÓN
    // ======================================

    await connection.commit();


    // ======================================
    // RESPUESTA
    // ======================================

    res.status(200).json({

      id:
        resultado.insertId,

      solicitud: {

        id:
          solicitud.id,

        numeroExpediente:
          solicitudDb.numeroExpediente,

        estado:
          'PROGRAMADO',

        notificador: {
          id:
            Number(notificadorId)
        }

      },

      fechaAudiencia,

      horaAudiencia,

      lugar

    });

  }

  catch (error) {

    try {

      await connection.rollback();

    }

    catch (rollbackError) {

      console.error(
        'Error haciendo rollback:',
        rollbackError
      );

    }


    console.error(
      'Error programando audiencia:',
      error
    );


    res.status(500).json({
      mensaje:
        error.message ||
        'Error al programar la audiencia.'
    });

  }

  finally {

    connection.release();

  }

}
async function listarPorConciliador(req, res) {
  try {

    const { id } = req.params;

    const [audiencias] = await db.query(
      `
        SELECT
          a.id,

          DATE_FORMAT(
            a.fecha_audiencia,
            '%Y-%m-%d'
          ) AS fechaAudiencia,

          TIME_FORMAT(
            a.hora_audiencia,
            '%H:%i:%s'
          ) AS horaAudiencia,

          a.lugar,

          a.asistencia_solicitante
            AS asistenciaSolicitante,

          a.asistencia_invitado
            AS asistenciaInvitado,

          a.resultado_tipo
            AS resultadoTipo,

          a.resultado_detalle
            AS resultadoDetalle,

          a.abogado_verificador_id
            AS abogadoVerificadorId,

          s.id
            AS solicitudId,

          s.numero_expediente
            AS numeroExpediente,

          s.estado,

          s.materia_conciliable
            AS materiaConciliable,

          s.hechos,

          s.pretension
            AS controversia,

          sol.id
            AS solicitanteId,

          sol.dni
            AS solicitanteDni,

          sol.nombres
            AS solicitanteNombres,

          sol.apellidos
            AS solicitanteApellidos,

          sol.domicilio
            AS solicitanteDomicilio,

          inv.id
            AS invitadoId,

          inv.dni
            AS invitadoDni,

          inv.nombres
            AS invitadoNombres,

          inv.apellidos
            AS invitadoApellidos,

          inv.domicilio
            AS invitadoDomicilio

        FROM audiencias a

        INNER JOIN solicitudes s
          ON s.id = a.solicitud_id

        LEFT JOIN personas sol
          ON sol.id = s.solicitante_id

        LEFT JOIN personas inv
          ON inv.id = s.invitado_id

        WHERE
          s.conciliador_id = ?

        ORDER BY
          a.id DESC
      `,
      [id]
    );


    const respuesta =
      audiencias.map(
        a => ({

          id:
            a.id,

          fechaAudiencia:
            a.fechaAudiencia,

          horaAudiencia:
            a.horaAudiencia,

          lugar:
            a.lugar,

          asistenciaSolicitante:
            a.asistenciaSolicitante,

          asistenciaInvitado:
            a.asistenciaInvitado,

          resultadoTipo:
            a.resultadoTipo,

          resultadoDetalle:
            a.resultadoDetalle,

          abogadoVerificadorId:
            a.abogadoVerificadorId,

          solicitud: {

            id:
              a.solicitudId,

            numeroExpediente:
              a.numeroExpediente,

            estado:
              a.estado,

            materiaConciliable:
              a.materiaConciliable,

            hechos:
              a.hechos,

            controversia:
              a.controversia,

            solicitante:
              a.solicitanteId
                ? {
                    id:
                      a.solicitanteId,

                    dni:
                      a.solicitanteDni,

                    nombres:
                      a.solicitanteNombres,

                    apellidos:
                      a.solicitanteApellidos,

                    domicilio:
                      a.solicitanteDomicilio
                  }
                : null,

            invitado:
              a.invitadoId
                ? {
                    id:
                      a.invitadoId,

                    dni:
                      a.invitadoDni,

                    nombres:
                      a.invitadoNombres,

                    apellidos:
                      a.invitadoApellidos,

                    domicilio:
                      a.invitadoDomicilio
                  }
                : null

          }

        })
      );


    res.json(
      respuesta
    );

  }

  catch (error) {

    console.error(
      'Error cargando agenda del conciliador:',
      error
    );


    res.status(500).json({
      mensaje:
        'Error al obtener la agenda del conciliador.'
    });

  }
}
// ==========================================
// OBTENER AUDIENCIA POR ID
// ==========================================
async function obtenerAudienciaPorId(req, res) {
  try {
    const { id } = req.params;

    const [filas] = await db.query(
      `
      SELECT
        a.id,
        DATE_FORMAT(a.fecha_audiencia, '%Y-%m-%d') AS fechaAudiencia,
        TIME_FORMAT(a.hora_audiencia, '%H:%i:%s') AS horaAudiencia,
        a.lugar,
        a.asistencia_solicitante AS asistenciaSolicitante,
        a.asistencia_invitado AS asistenciaInvitado,
        a.resultado_tipo AS resultadoTipo,
        a.resultado_detalle AS resultadoDetalle,
        a.abogado_verificador_id AS abogadoVerificadorId,

        s.id AS solicitudId,
        s.numero_expediente AS numeroExpediente,
        s.estado,
        s.materia_conciliable AS materiaConciliable,
        s.hechos,
        s.pretension AS controversia,

        sol.id AS solicitanteId,
sol.dni AS solicitanteDni,
sol.nombres AS solicitanteNombres,
sol.apellidos AS solicitanteApellidos,
sol.domicilio AS solicitanteDomicilio,

inv.id AS invitadoId,
inv.dni AS invitadoDni,
inv.nombres AS invitadoNombres,
inv.apellidos AS invitadoApellidos,
inv.domicilio AS invitadoDomicilio
      FROM audiencias a

      INNER JOIN solicitudes s
        ON s.id = a.solicitud_id

      LEFT JOIN personas sol
        ON sol.id = s.solicitante_id

      LEFT JOIN personas inv
        ON inv.id = s.invitado_id

      WHERE a.id = ?
      `,
      [id]
    );

    if (filas.length === 0) {
      return res.status(404).json({
        mensaje: 'Audiencia no encontrada.'
      });
    }

    const a = filas[0];

    res.json({
      id: a.id,
      fechaAudiencia: a.fechaAudiencia,
      horaAudiencia: a.horaAudiencia,
      lugar: a.lugar,
      asistenciaSolicitante: a.asistenciaSolicitante,
      asistenciaInvitado: a.asistenciaInvitado,
      resultadoTipo: a.resultadoTipo,
      resultadoDetalle: a.resultadoDetalle,

      solicitud: {
  id: a.solicitudId,
  numeroExpediente: a.numeroExpediente,
  estado: a.estado,
  materiaConciliable: a.materiaConciliable,

  hechos: a.hechos,
  controversia: a.controversia,

  solicitante: a.solicitanteId
  ? {
      id: a.solicitanteId,
      dni: a.solicitanteDni,
      nombres: a.solicitanteNombres,
      apellidos: a.solicitanteApellidos,
      domicilio: a.solicitanteDomicilio
    }
  : null,

invitado: a.invitadoId
  ? {
      id: a.invitadoId,
      dni: a.invitadoDni,
      nombres: a.invitadoNombres,
      apellidos: a.invitadoApellidos,
      domicilio: a.invitadoDomicilio
    }
  : null
}
    });

  } catch (error) {
    console.error(
      'Error obteniendo audiencia:',
      error
    );

    res.status(500).json({
      mensaje: 'Error al obtener la audiencia.'
    });
  }
}


// ==========================================
// REGISTRAR RESULTADO DE AUDIENCIA
// ==========================================
async function registrarResultado(req, res) {

  const connection =
    await db.getConnection();

  try {

    const { id } =
      req.params;

    const {
      asistenciaSolicitante,
      asistenciaInvitado,
      resultadoTipo,
      resultadoDetalle,

      // Datos usados cuando se reprograma
      fechaAudiencia,
      horaAudiencia,
      lugar

    } = req.body;


    await connection.beginTransaction();


    // ======================================
    // 1. OBTENER AUDIENCIA ACTUAL
    // ======================================

    const [audiencias] =
      await connection.query(
        `
          SELECT
            a.id,
            a.solicitud_id AS solicitudId,
            a.asistencia_solicitante AS asistenciaSolicitante,
            a.asistencia_invitado AS asistenciaInvitado,
            a.fecha_audiencia AS fechaAudiencia,
            a.hora_audiencia AS horaAudiencia,
            a.lugar,

            s.conciliador_id AS conciliadorId

          FROM audiencias a

          INNER JOIN solicitudes s
            ON s.id = a.solicitud_id

          WHERE a.id = ?

          FOR UPDATE
        `,
        [id]
      );


    if (
      audiencias.length === 0
    ) {

      await connection.rollback();

      return res.status(404).json({
        mensaje:
          'Audiencia no encontrada.'
      });

    }


    const audiencia =
      audiencias[0];


    // ======================================
    // 2. DETECTAR SI ES REPROGRAMACIÓN
    // ======================================

    const esReprogramacion =
      Boolean(
        fechaAudiencia &&
        horaAudiencia
      );


    // ======================================
    // 3. REPROGRAMACIÓN
    // ======================================

    if (
      esReprogramacion
    ) {

      const nuevoLugar =
        lugar ||
        audiencia.lugar;


      // ====================================
      // VALIDAR CRUCE DE AGENDA
      // ====================================

      if (
        audiencia.conciliadorId
      ) {

        const [cruces] =
          await connection.query(
            `
              SELECT
                COUNT(*) AS cantidad

              FROM audiencias a

              INNER JOIN solicitudes s
                ON s.id = a.solicitud_id

              WHERE
                a.id <> ?

                AND a.fecha_audiencia = ?

                AND a.hora_audiencia = ?

                AND (
                  s.conciliador_id = ?
                  OR a.lugar = ?
                )
            `,
            [
              id,
              fechaAudiencia,
              horaAudiencia,
              audiencia.conciliadorId,
              nuevoLugar
            ]
          );


        if (
          Number(
            cruces[0].cantidad
          ) > 0
        ) {

          await connection.rollback();

          return res.status(409).json({
            mensaje:
              `⚠️ CONFLICTO DE AGENDA: El Conciliador o la Sala (${nuevoLugar}) ya están ocupados en esa fecha y hora.`
          });

        }

      }


      // ====================================
      // ACTUALIZAR LA MISMA AUDIENCIA
      //
      // Debido a que solicitud_id actualmente
      // es UNIQUE en nuestra base de datos.
      // ====================================

      await connection.query(
        `
          UPDATE audiencias

          SET
            fecha_audiencia = ?,
            hora_audiencia = ?,
            lugar = ?,

            asistencia_solicitante = NULL,
            asistencia_invitado = NULL,

            resultado_tipo = ?,
            resultado_detalle = ?

          WHERE id = ?
        `,
        [
          fechaAudiencia,
          horaAudiencia,
          nuevoLugar,
          resultadoTipo || null,
          resultadoDetalle || null,
          id
        ]
      );


      // ====================================
      // SOLICITUD VUELVE A PROGRAMADO
      // ====================================

      await connection.query(
        `
          UPDATE solicitudes

          SET estado = 'PROGRAMADO'

          WHERE id = ?
        `,
        [
          audiencia.solicitudId
        ]
      );


      await connection.commit();


      return res.json({

        id:
          Number(id),

        reprogramada:
          true,

        fechaAudiencia,

        horaAudiencia,

        lugar:
          nuevoLugar,

        resultadoTipo:
          resultadoTipo || null,

        resultadoDetalle:
          resultadoDetalle || null,

        estadoSolicitud:
          'PROGRAMADO'

      });

    }


    // ======================================
    // 4. FLUJO NORMAL
    //
    // Acuerdo Total, Parcial, etc.
    // ======================================

    const asistenciaSolFinal =
      asistenciaSolicitante ??
      audiencia.asistenciaSolicitante ??
      null;


    const asistenciaInvFinal =
      asistenciaInvitado ??
      audiencia.asistenciaInvitado ??
      null;


    await connection.query(
      `
        UPDATE audiencias

        SET
          asistencia_solicitante = ?,
          asistencia_invitado = ?,
          resultado_tipo = ?,
          resultado_detalle = ?

        WHERE id = ?
      `,
      [
        asistenciaSolFinal,
        asistenciaInvFinal,
        resultadoTipo || null,
        resultadoDetalle || null,
        id
      ]
    );


    // ======================================
    // 5. MISMA LÓGICA QUE YA TENÍAMOS
    // ======================================

    let nuevoEstado;


    if (
      resultadoDetalle &&
      resultadoDetalle.includes(
        'actaUrl'
      )
    ) {

      if (
        resultadoTipo &&
        (
          resultadoTipo
            .toLowerCase() ===
            'acuerdo total'

          ||

          resultadoTipo.includes(
            'Acuerdo Parcial'
          )
        )
      ) {

        nuevoEstado =
          'PENDIENTE_FIRMA';

      }

      else {

        nuevoEstado =
          'PENDIENTE_FIRMA';

      }

    }


    else if (
      resultadoTipo &&
      resultadoTipo.includes(
        'Acuerdo'
      )
    ) {

      nuevoEstado =
        'PENDIENTE_ACTA';

    }


    else {

      nuevoEstado =
        'CONCLUIDO_SIN_ACUERDO';

    }


    // ======================================
    // 6. ACTUALIZAR SOLICITUD
    // ======================================

    await connection.query(
      `
        UPDATE solicitudes

        SET estado = ?

        WHERE id = ?
      `,
      [
        nuevoEstado,
        audiencia.solicitudId
      ]
    );


    await connection.commit();


    res.json({

      id:
        Number(id),

      reprogramada:
        false,

      asistenciaSolicitante:
        asistenciaSolFinal,

      asistenciaInvitado:
        asistenciaInvFinal,

      resultadoTipo:
        resultadoTipo || null,

      resultadoDetalle:
        resultadoDetalle || null,

      estadoSolicitud:
        nuevoEstado

    });

  }

  catch (error) {

    try {

      await connection.rollback();

    }

    catch (rollbackError) {

      console.error(
        'Error haciendo rollback:',
        rollbackError
      );

    }


    console.error(
      'Error registrando resultado:',
      error
    );


    res.status(500).json({
      mensaje:
        error.message ||
        'Error al registrar el resultado.'
    });

  }

  finally {

    connection.release();

  }

}
async function listarPorNotificador(req, res) {
  try {

    const { id } = req.params;

    const [audiencias] = await db.query(
      `
        SELECT
          a.id,

          DATE_FORMAT(
            a.fecha_audiencia,
            '%Y-%m-%d'
          ) AS fechaAudiencia,

          TIME_FORMAT(
            a.hora_audiencia,
            '%H:%i:%s'
          ) AS horaAudiencia,

          a.lugar,

          a.asistencia_solicitante
            AS asistenciaSolicitante,

          a.asistencia_invitado
            AS asistenciaInvitado,

          a.resultado_tipo
            AS resultadoTipo,

          a.resultado_detalle
            AS resultadoDetalle,

          s.id
            AS solicitudId,

          s.numero_expediente
            AS numeroExpediente,

          s.estado,

          s.materia_conciliable
            AS materiaConciliable,

          s.notificador_id
            AS notificadorId,

          sol.id
            AS solicitanteId,

          sol.dni
            AS solicitanteDni,

          sol.nombres
            AS solicitanteNombres,

          sol.apellidos
            AS solicitanteApellidos,

          sol.domicilio
            AS solicitanteDomicilio,

          sol.telefono
            AS solicitanteTelefono,

          inv.id
            AS invitadoId,

          inv.dni
            AS invitadoDni,

          inv.nombres
            AS invitadoNombres,

          inv.apellidos
            AS invitadoApellidos,

          inv.domicilio
            AS invitadoDomicilio,

          inv.telefono
            AS invitadoTelefono

        FROM audiencias a

        INNER JOIN solicitudes s
          ON s.id = a.solicitud_id

        LEFT JOIN personas sol
          ON sol.id = s.solicitante_id

        LEFT JOIN personas inv
          ON inv.id = s.invitado_id

        WHERE
          s.notificador_id = ?

        ORDER BY
          a.fecha_audiencia ASC,
          a.hora_audiencia ASC
      `,
      [id]
    );


    const respuesta =
      audiencias.map(
        a => ({

          id:
            a.id,

          fechaAudiencia:
            a.fechaAudiencia,

          horaAudiencia:
            a.horaAudiencia,

          lugar:
            a.lugar,

          asistenciaSolicitante:
            a.asistenciaSolicitante,

          asistenciaInvitado:
            a.asistenciaInvitado,

          resultadoTipo:
            a.resultadoTipo,

          resultadoDetalle:
            a.resultadoDetalle,

          solicitud: {

            id:
              a.solicitudId,

            numeroExpediente:
              a.numeroExpediente,

            estado:
              a.estado,

            materiaConciliable:
              a.materiaConciliable,

            notificadorId:
              a.notificadorId,

            solicitante:
              a.solicitanteId
                ? {
                    id:
                      a.solicitanteId,

                    dni:
                      a.solicitanteDni,

                    nombres:
                      a.solicitanteNombres,

                    apellidos:
                      a.solicitanteApellidos,

                    domicilio:
                      a.solicitanteDomicilio,

                    telefono:
                      a.solicitanteTelefono
                  }
                : null,

            invitado:
              a.invitadoId
                ? {
                    id:
                      a.invitadoId,

                    dni:
                      a.invitadoDni,

                    nombres:
                      a.invitadoNombres,

                    apellidos:
                      a.invitadoApellidos,

                    domicilio:
                      a.invitadoDomicilio,

                    telefono:
                      a.invitadoTelefono
                  }
                : null

          }

        })
      );


    res.json(
      respuesta
    );

  }

  catch (error) {

    console.error(
      'Error cargando audiencias del notificador:',
      error
    );


    res.status(500).json({
      mensaje:
        'Error al obtener las audiencias del notificador.'
    });

  }
}

module.exports = {
  programarAudiencia,
  listarPorConciliador,
  listarPorNotificador,
  obtenerAudienciaPorId,
  registrarResultado
};