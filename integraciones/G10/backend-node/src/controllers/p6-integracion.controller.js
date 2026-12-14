'use strict';
// Conserva el documento de Esperanza Viva. La firma es separada y se asocia
// al SHA-256 de los bytes exactos del archivo, no a su vista en pantalla.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const db = require('../config/db');
const { firmarDocumento, verificarDocumento } = require('../services/p6.service');
const UPLOADS = path.resolve(__dirname, '../../uploads');
const CAMPOS = { dni: 'dni_archivo_url', pruebas: 'pruebas_archivo_url', firma: 'firma_archivo_url' };

async function obtenerDocumento(req) {
  const { id, tipo } = req.params;
  if (!/^[1-9]\d{0,9}$/.test(String(id)) || !Object.hasOwn(CAMPOS, tipo)) {
    const error = new Error('Expediente o tipo de documento incorrecto'); error.status = 400; throw error;
  }
  const campo = CAMPOS[tipo]; // Lista fija de columnas: no interpolar valores libres
  const [filas] = await db.query(`SELECT numero_expediente, ${campo} AS archivo FROM solicitudes WHERE id = ?`, [id]);
  if (!filas.length) { const e = new Error('Expediente no encontrado'); e.status = 404; throw e; }
  const archivo = filas[0].archivo;
  if (!archivo || typeof archivo !== 'string' || path.basename(archivo) !== archivo || archivo.includes('\\')) {
    const e = new Error('El expediente no tiene un adjunto válido'); e.status = 404; throw e;
  }
  const destino = path.resolve(UPLOADS, archivo);
  let real;
  try { real = await fs.realpath(destino); }
  catch (err) { if (err.code === 'ENOENT') { const e = new Error('Archivo no encontrado'); e.status = 404; throw e; } throw err; }
  if (!real.startsWith(UPLOADS + path.sep)) { const e = new Error('Ruta de archivo no permitida'); e.status = 403; throw e; }
  const info = await fs.stat(real);
  if (!info.isFile() || info.size === 0 || info.size > 10 * 1024 * 1024) {
    const e = new Error('Documento vacío o superior a 10 MiB'); e.status = 413; throw e;
  }
  const contenido = await fs.readFile(real);
  return {
    solicitud_id: Number(id), tipo, nombre: archivo,
    expediente: filas[0].numero_expediente,
    contenido, sha256: crypto.createHash('sha256').update(contenido).digest('hex')
  };
}
function responderError(res, error) {
  const status = Number(error.status) || 502;
  // No reenviar contenido de errores remotos que pudiera filtrar rutas o secretos.
  if (status >= 500) console.error('Integración P6:', error.message);
  return res.status(status).json({ status: 'ERROR', mensaje: status >= 500 ? 'No se pudo completar la operación con P6' : error.message });
}
async function firmar(req, res) {
  try {
    const doc = await obtenerDocumento(req);
    const [anteriores] = await db.query(
      'SELECT id, sha256, firma_b64, key_id, creado_en FROM firmas_p6 WHERE solicitud_id=? AND tipo=? ORDER BY id DESC LIMIT 1',
      [doc.solicitud_id, doc.tipo]
    );
    // Nunca reutilizar una firma solo por coincidencia del hash almacenado:
    // también comprobamos criptográficamente la firma existente en P6.
    if (anteriores.length && anteriores[0].sha256 === doc.sha256) {
      let existenteValida = false;
      try {
        existenteValida = await verificarDocumento(doc.contenido, anteriores[0].firma_b64);
      } catch (error) {
        // Si P6 no responde, no ocultamos el fallo ni declaramos una firma válida.
        throw error;
      }
      if (existenteValida) {
        return res.json({ status: 'OK', firmada: true, reutilizada: true, sha256: doc.sha256,
          key_id: anteriores[0].key_id, firma_id: anteriores[0].id });
      }
    }
    const firma = await firmarDocumento(doc.contenido);
    const [resultado] = await db.query(
      `INSERT INTO firmas_p6 (solicitud_id, tipo, nombre_archivo, sha256, firma_b64,
        algoritmo, key_id, firmado_por) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [doc.solicitud_id, doc.tipo, doc.nombre, firma.sha256,
       firma.signature_b64, firma.alg, firma.key_id, String(req.usuario.usuario || 'director')]
    );
    return res.status(201).json({ status: 'OK', firmada: true, reutilizada: false,
      firma_id: resultado.insertId, sha256: firma.sha256, alg: firma.alg, key_id: firma.key_id });
  } catch (error) { return responderError(res, error); }
}
async function verificar(req, res) {
  try {
    const doc = await obtenerDocumento(req);
    const [filas] = await db.query(
      'SELECT id, sha256, firma_b64, key_id, algoritmo, creado_en FROM firmas_p6 WHERE solicitud_id=? AND tipo=? ORDER BY id DESC LIMIT 1',
      [doc.solicitud_id, doc.tipo]
    );
    if (!filas.length) { const e = new Error('No existe una firma registrada para este documento'); e.status = 404; throw e; }
    const f = filas[0];
    const validacionCriptografica = await verificarDocumento(doc.contenido, f.firma_b64);
    const hashCoincide = doc.sha256 === f.sha256;
    return res.json({ status: 'OK', valid: validacionCriptografica && hashCoincide,
      sha256_actual: doc.sha256, sha256_firmado: f.sha256,
      hash_coincide: hashCoincide,
      firma_id: f.id, key_id: f.key_id, alg: f.algoritmo });
  } catch (error) { return responderError(res, error); }
}
async function estado(req, res) {
  try {
    const doc = await obtenerDocumento(req);
    const [filas] = await db.query(
      'SELECT id, sha256, key_id, algoritmo, creado_en FROM firmas_p6 WHERE solicitud_id=? AND tipo=? ORDER BY id DESC LIMIT 1',
      [doc.solicitud_id, doc.tipo]
    );
    const fila = filas[0];
    return res.json({ status: 'OK', firmada: !!fila,
      hash_coincide: !!fila && fila.sha256 === doc.sha256,
      sha256_actual: doc.sha256,
      firma_id: fila?.id ?? null, key_id: fila?.key_id ?? null, creado_en: fila?.creado_en ?? null });
  } catch (error) { return responderError(res, error); }
}
module.exports = { firmar, verificar, estado };
