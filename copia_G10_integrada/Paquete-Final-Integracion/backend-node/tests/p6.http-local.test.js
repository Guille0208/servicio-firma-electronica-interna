'use strict';
// Prueba de red real Node -> HTTP -> firmador Ed25519 de LABORATORIO.
// No inicia el firmad C ni usa el servicio P6 de la VM; NO contar como E2E real.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { firmarDocumento, verificarDocumento } = require('../src/services/p6.service');

const documento = fs.readFileSync(path.resolve(__dirname,'../uploads/dni_demo_ficticio.pdf'));
const llaves = crypto.generateKeyPairSync('ed25519');
const credenciales = { token:'token-lab-G10-muy-largo-0000000000000',edgeKey:'edge-lab-G10-muy-largo-00000000000000' };
let servidor;
let baseUrl;

// Servidor deliberadamente limitado a loopback y sin registros de credenciales.
const solicitud = async (req,res) => {
  const responder = (codigo, contenido) => {
    res.writeHead(codigo,{ 'Content-Type':'application/json' });
    res.end(JSON.stringify(contenido));
  };
  if (req.headers.authorization !== 'Bearer '+credenciales.token || req.headers['x-p6-edge-key'] !== credenciales.edgeKey) {
    return responder(401,{status:'ERROR',code:'UNAUTHORIZED'});
  }
  if (req.method !== 'POST' || !['/api/v1/sign','/api/v1/verify'].includes(req.url)) {
    return responder(404,{status:'ERROR',code:'NOT_FOUND'});
  }
  const partes=[];
  for await (const chunk of req) partes.push(chunk);
  let payload;
  try { payload=JSON.parse(Buffer.concat(partes).toString('utf8')); }
  catch {return responder(400,{status:'ERROR',code:'BAD_REQUEST'});}
  const buffer = Buffer.from(payload.data_b64||'', 'base64');
  if (req.url==='/api/v1/sign') {
    return responder(200,{status:'OK',request_id:payload.request_id,alg:'Ed25519',key_id:'lab-ephemeral',
      signature_b64:crypto.sign(null,buffer,llaves.privateKey).toString('base64')});
  }
  const valido = crypto.verify(null,buffer,llaves.publicKey,Buffer.from(payload.signature_b64||'', 'base64'));
  return responder(200,{status:'OK',request_id:payload.request_id,valid:valido});
};

test('HTTP local con Ed25519 real de Node: PDF original, adulterado y autenticación', async t => {
  servidor=http.createServer((req,res)=>{solicitud(req,res).catch(()=>{res.writeHead(500);res.end();});});
  await new Promise((resolve,reject)=>{servidor.once('error',reject);servidor.listen(0,'127.0.0.1',resolve);});
  t.after(()=>new Promise(resolve=>servidor.close(resolve)));
  baseUrl=`http://127.0.0.1:${servidor.address().port}`;
  const cred={...credenciales,baseUrl};
  const hash=crypto.createHash('sha256').update(documento).digest('hex');
  const firma=await firmarDocumento(documento,cred);
  assert.equal(firma.sha256,hash);
  assert.equal(firma.alg,'Ed25519');
  assert.equal(await verificarDocumento(documento,firma.signature_b64,cred),true);
  const alterado=Buffer.concat([documento,Buffer.from('ALTERADO')]);
  assert.equal(await verificarDocumento(alterado,firma.signature_b64,cred),false);
  await assert.rejects(firmarDocumento(documento,{...cred,edgeKey:'incorrecta'}),/HTTP 401/);
  await assert.rejects(firmarDocumento(documento,{...cred,token:'incorrecto'}),/HTTP 401/);
});
