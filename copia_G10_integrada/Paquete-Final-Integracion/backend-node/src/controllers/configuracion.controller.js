const db = require('../config/db');

// ======================================================
// LISTAR TODA LA CONFIGURACIÓN
// Equivale a:
// GET /api/configuracion
// ======================================================
async function listarTodo(req, res) {
  try {
    const [configuraciones] = await db.query(`
      SELECT
        id,
        clave,
        valor,
        categoria
      FROM configuracion_sistema
      ORDER BY id ASC
    `);

    res.json(configuraciones);

  } catch (error) {
    console.error('Error listando configuraciones:', error);

    res.status(500).json({
      mensaje: 'Error al obtener las configuraciones'
    });
  }
}


// ======================================================
// LISTAR POR CATEGORÍA
// Equivale a:
// GET /api/configuracion/categoria/ESTADO
// GET /api/configuracion/categoria/MATERIA
// GET /api/configuracion/categoria/RECHAZO
// ======================================================
async function listarPorCategoria(req, res) {
  try {
    const { cat } = req.params;

    const [configuraciones] = await db.query(`
      SELECT
        id,
        clave,
        valor,
        categoria
      FROM configuracion_sistema
      WHERE categoria = ?
      ORDER BY id ASC
    `, [cat.toUpperCase()]);

    res.json(configuraciones);

  } catch (error) {
    console.error('Error listando configuraciones por categoría:', error);

    res.status(500).json({
      mensaje: 'Error al obtener las configuraciones'
    });
  }
}


// ======================================================
// GUARDAR CONFIGURACIÓN
// Equivale a:
// POST /api/configuracion
// ======================================================
async function guardarConfiguracion(req, res) {
  try {
    let {
      clave,
      valor,
      categoria
    } = req.body;

    if (!valor || !categoria) {
      return res.status(400).json({
        mensaje: 'La categoría y el valor son obligatorios'
      });
    }

    valor = valor.trim().toUpperCase();
    categoria = categoria.trim().toUpperCase();

    // El Angular original no envía "clave".
    // Por eso la generamos automáticamente.
    if (!clave || !clave.trim()) {
      const valorClave = valor
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      clave = `${categoria}_${valorClave}`;
    }

    // Evitamos duplicados por categoría + valor
    const [existentes] = await db.query(`
      SELECT id
      FROM configuracion_sistema
      WHERE categoria = ?
        AND UPPER(valor) = UPPER(?)
      LIMIT 1
    `, [categoria, valor]);

    if (existentes.length > 0) {
      return res.status(409).json({
        mensaje: 'Este valor ya existe en la categoría seleccionada'
      });
    }

    const [resultado] = await db.query(`
      INSERT INTO configuracion_sistema
        (clave, valor, categoria)
      VALUES (?, ?, ?)
    `, [
      clave,
      valor,
      categoria
    ]);

    const [nuevoRegistro] = await db.query(`
      SELECT
        id,
        clave,
        valor,
        categoria
      FROM configuracion_sistema
      WHERE id = ?
    `, [resultado.insertId]);

    res.status(201).json(nuevoRegistro[0]);

  } catch (error) {
    console.error('Error guardando configuración:', error);

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensaje: 'Ya existe una configuración con esa clave'
      });
    }

    res.status(500).json({
      mensaje: 'Error al guardar la configuración'
    });
  }
}


// ======================================================
// ACTUALIZAR CONFIGURACIÓN
// Equivale a:
// PUT /api/configuracion/:id
// ======================================================
async function actualizarConfiguracion(req, res) {
  try {
    const { id } = req.params;

    const {
      clave,
      valor,
      categoria
    } = req.body;

    const [existente] = await db.query(`
      SELECT *
      FROM configuracion_sistema
      WHERE id = ?
    `, [id]);

    if (existente.length === 0) {
      return res.status(404).json({
        mensaje: 'Configuración no encontrada'
      });
    }

    const configActual = existente[0];

    const nuevaClave =
      clave !== undefined && clave !== ''
        ? clave
        : configActual.clave;

    const nuevoValor =
      valor !== undefined && valor !== ''
        ? valor
        : configActual.valor;

    const nuevaCategoria =
      categoria !== undefined && categoria !== ''
        ? categoria.toUpperCase()
        : configActual.categoria;

    await db.query(`
      UPDATE configuracion_sistema
      SET
        clave = ?,
        valor = ?,
        categoria = ?
      WHERE id = ?
    `, [
      nuevaClave,
      nuevoValor,
      nuevaCategoria,
      id
    ]);

    const [actualizada] = await db.query(`
      SELECT
        id,
        clave,
        valor,
        categoria
      FROM configuracion_sistema
      WHERE id = ?
    `, [id]);

    res.json(actualizada[0]);

  } catch (error) {
    console.error('Error actualizando configuración:', error);

    res.status(500).json({
      mensaje: 'Error al actualizar la configuración'
    });
  }
}


module.exports = {
  listarTodo,
  listarPorCategoria,
  guardarConfiguracion,
  actualizarConfiguracion
};