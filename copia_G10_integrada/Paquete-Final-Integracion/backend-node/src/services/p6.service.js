'use strict';
// Puente entre Express y P6. Solo se ejecuta en el backend.
const crypto = require('node:crypto');
const MAX_DOC = 10 * 1024 * 1024;

function validarDocumento(buffer) {
  if (!Buffer.isBuffer(buffer) || !buffer.length || buffer.length > MAX_DOC) {
    throw new Error('Documento vacío o superior a 10 MiB');
  }
}
function credencialesDesdeEntorno() {
  return {
    token: process.env.P6_G10_TOKEN,
    edgeKey: process.env.P6_G10_EDGE_KEY,
    baseUrl: process.env.P6_BASE_URL || 'http://127.0.0.1:8056'
  };
}
async function solicitarP6(ruta, cuerpo, credenciales = credencialesDesdeEntorno()) {
  const { token, edgeKey, baseUrl } = credenciales;
  if (!token || !edgeKey || token.startsWith('CAMBIAR_') || edgeKey.startsWith('CAMBIAR_')) {
    throw new Error('P6 no tiene configuradas las credenciales de G10');
  }
  let url;
  try { url = new URL(baseUrl); } catch { throw new Error('URL de P6 inválida'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
      (url.protocol !== 'https:' && !(url.protocol === 'http:' && local))) {
    throw new Error('P6 requiere HTTPS fuera de la máquina local');
  }
  const response = await fetch(new URL(ruta, url.origin), {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'X-P6-Edge-Key': edgeKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(cuerpo),
    redirect: 'error',
    signal: AbortSignal.timeout(15000)
  });
  if (!response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    throw new Error(`Respuesta no JSON de P6 (HTTP ${response.status})`);
  }
  const data = await response.json();
  if (!response.ok || data.status !== 'OK') {
    throw new Error(`P6 rechazó la solicitud (HTTP ${response.status})`);
  }
  return data;
}
async function firmarDocumento(documento, credenciales) {
  validarDocumento(documento);
  const datos = await solicitarP6('/api/v1/sign', {
    request_id: crypto.randomUUID(),
    data_b64: documento.toString('base64')
  }, credenciales || credencialesDesdeEntorno());
  if (typeof datos.signature_b64 !== 'string' ||
      !/^[A-Za-z0-9+/]{86}==$/.test(datos.signature_b64)) {
    throw new Error('P6 no devolvió una firma Ed25519 válida');
  }
  return {
    signature_b64: datos.signature_b64,
    alg: datos.alg || 'Ed25519',
    key_id: datos.key_id || 'demo-local',
    sha256: crypto.createHash('sha256').update(documento).digest('hex')
  };
}
async function verificarDocumento(documento, firmaBase64, credenciales) {
  validarDocumento(documento);
  if (typeof firmaBase64 !== 'string' || !/^[A-Za-z0-9+/]{86}==$/.test(firmaBase64)) {
    throw new Error('Firma Ed25519 incorrecta');
  }
  const datos = await solicitarP6('/api/v1/verify', {
    request_id: crypto.randomUUID(),
    data_b64: documento.toString('base64'),
    signature_b64: firmaBase64
  }, credenciales || credencialesDesdeEntorno());
  if (typeof datos.valid !== 'boolean') throw new Error('Respuesta inesperada de P6');
  return datos.valid;
}
module.exports = { firmarDocumento, verificarDocumento, validarDocumento, credencialesDesdeEntorno };
