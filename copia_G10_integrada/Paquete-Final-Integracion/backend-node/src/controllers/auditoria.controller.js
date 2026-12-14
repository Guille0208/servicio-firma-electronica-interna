const db = require('../config/db');

async function listarAuditoria(req, res) {
  try {
    const [logs] = await db.query(`
      SELECT
        id,
        fecha_hora AS fechaHora,
        usuario_nombre AS usuarioNombre,
        accion,
        detalles,
        solicitud_id AS solicitudId
      FROM auditoria
      ORDER BY fecha_hora DESC
    `);

    res.json(logs);

  } catch (error) {
    console.error('Error listando auditoría:', error);

    res.status(500).json({
      mensaje: 'Error al obtener auditoría'
    });
  }
}

module.exports = {
  listarAuditoria
};