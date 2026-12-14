
const db = require('../config/db');

// LISTADO PAGINADO PARA EL DIRECTOR
async function listarSolicitudesPaginadas(req, res) {
  try {
    const paginaSolicitada = Number(req.query.pagina);
    const pagina =
      Number.isSafeInteger(paginaSolicitada) &&
      paginaSolicitada > 0
        ? paginaSolicitada
        : 1;

    const limite = 20;
    const busqueda = String(req.query.buscar || '')
      .trim()
      .slice(0, 100);

    const estado = String(req.query.estado || 'TOTAL')
      .toUpperCase();

    const condiciones = [];
    const parametros = [];

    if (estado === 'FINALIZADA') {
      condiciones.push(
        "s.estado IN ('FINALIZADA', 'APROBADA')"
      );
    } else if (estado !== 'TOTAL') {
      condiciones.push('s.estado = ?');
      parametros.push(estado);
    }

    if (busqueda) {
      condiciones.push(`(
        s.numero_expediente LIKE ?
        OR CONCAT(
          COALESCE(sol.nombres, ''), ' ',
          COALESCE(sol.apellidos, '')
        ) LIKE ?
        OR CONCAT(
          COALESCE(inv.nombres, ''), ' ',
          COALESCE(inv.apellidos, '')
        ) LIKE ?
      )`);

      const texto = `%${busqueda}%`;
      parametros.push(texto, texto, texto);
    }

    const where = condiciones.length
      ? `WHERE ${condiciones.join(' AND ')}`
      : '';

    const joinsPersonas = `
      LEFT JOIN personas sol
        ON sol.id = s.solicitante_id
      LEFT JOIN personas inv
        ON inv.id = s.invitado_id
    `;

    // Contar resultados para calcular las páginas.
    const [conteo] = await db.query(
      `SELECT COUNT(*) AS total
       FROM solicitudes s
       ${joinsPersonas}
       ${where}`,
      parametros
    );

    const total = Number(conteo[0].total);
    const totalPaginas = Math.max(
      1,
      Math.ceil(total / limite)
    );

    const paginaActual = Math.min(pagina, totalPaginas);
    const offset = (paginaActual - 1) * limite;

    // Consultar únicamente los 20 registros de esta página.
    const [solicitudes] = await db.query(
      `SELECT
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
          COALESCE(sol.nombres, ''), ' ',
          COALESCE(sol.apellidos, '')
        ) AS solicitanteNombre,

        sol.dni AS solicitanteDni,

        CONCAT(
          COALESCE(apo.nombres, ''), ' ',
          COALESCE(apo.apellidos, '')
        ) AS apoderadoNombre,

        apo.dni AS apoderadoDni,

        CONCAT(
          COALESCE(inv.nombres, ''), ' ',
          COALESCE(inv.apellidos, '')
        ) AS invitadoNombre,

        inv.dni AS invitadoDni,

        s.conciliador_id AS conciliadorId,
        conc.nombre_completo AS conciliadorNombre

      FROM solicitudes s

      ${joinsPersonas}

      LEFT JOIN personas apo
        ON apo.id = s.apoderado_id

      LEFT JOIN usuarios_sistema conc
        ON conc.id = s.conciliador_id


      LEFT JOIN (
        SELECT
          solicitud_id,
          MAX(id) AS ultima_audiencia_id
        FROM audiencias
        GROUP BY solicitud_id
      ) ultima
        ON ultima.solicitud_id = s.id

      LEFT JOIN audiencias a
        ON a.id = ultima.ultima_audiencia_id


      ${where}

      ORDER BY s.fecha_presentacion DESC, s.id DESC
      LIMIT ? OFFSET ?`,
      [...parametros, limite, offset]
    );

    solicitudes.forEach(s => {
      if (!s.apoderadoNombre?.trim()) {
        s.apoderadoNombre = null;
      }
    });
    // ESTADÍSTICAS GENERALES
    // Se calculan sobre todos los expedientes,
    // no solamente sobre los 20 de esta página.

    const [estadisticasRows] = await db.query(`
      SELECT
        COUNT(*) AS total,

        SUM(
          CASE WHEN estado = 'PENDIENTE'
          THEN 1 ELSE 0 END
        ) AS pendientes,

        SUM(
          CASE WHEN estado = 'OBSERVADA'
          THEN 1 ELSE 0 END
        ) AS observadas,

        SUM(
          CASE WHEN estado IN ('FINALIZADA', 'APROBADA')
          THEN 1 ELSE 0 END
        ) AS finalizadas,

        SUM(
          CASE WHEN estado = 'CONCLUIDO_SIN_ACUERDO'
          THEN 1 ELSE 0 END
        ) AS sinAcuerdo

      FROM solicitudes
    `);

    const datos = estadisticasRows[0];

    const estadisticas = {
      total: Number(datos.total || 0),
      pendientes: Number(datos.pendientes || 0),
      observadas: Number(datos.observadas || 0),
      finalizadas: Number(datos.finalizadas || 0),
      sinAcuerdo: Number(datos.sinAcuerdo || 0)
    };

    res.json({
      solicitudes,
      total,
      pagina: paginaActual,
      limite,
      totalPaginas,
      estadisticas
    });

  } catch (error) {
    console.error(
      'Error listando solicitudes paginadas:',
      error
    );

    res.status(500).json({
      mensaje: 'Error al obtener solicitudes paginadas'
    });
  }
}

module.exports = {
  listarSolicitudesPaginadas
};
