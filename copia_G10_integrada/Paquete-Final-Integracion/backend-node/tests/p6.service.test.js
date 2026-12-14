'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const p6 = require('../src/services/p6.service');
const crypto = require('node:crypto');
const credenciales={token:'x'.repeat(48),edgeKey:'y'.repeat(48),baseUrl:'http://127.0.0.1:8056'};
const mensaje=Buffer.from('%PDF-1.4\nArchivo de prueba\n');
const firma=Buffer.alloc(64,7).toString('base64');
test('rechaza documento vacío y tamaño excesivo',async()=>{
 await assert.rejects(p6.firmarDocumento(Buffer.alloc(0),credenciales),/vacío/);
 await assert.rejects(p6.firmarDocumento(Buffer.alloc(10*1024*1024+1),credenciales),/10 MiB/);
});
test('exige HTTPS fuera de localhost',async()=>{
 await assert.rejects(p6.firmarDocumento(mensaje,{...credenciales,baseUrl:'http://ejemplo.com'}),/HTTPS/);
});
test('firma y verifica mediante contrato JSON',async()=>{
 const old=global.fetch;let llamadas=0;
 global.fetch=async(url,opt)=>{
  llamadas++;
  assert.match(url.href,/\/api\/v1\/(sign|verify)$/);
  assert.equal(opt.headers['X-P6-Edge-Key'],credenciales.edgeKey);
  const req=JSON.parse(opt.body);
  assert.equal(req.data_b64,mensaje.toString('base64'));
  return {
   ok:true,status:200,headers:{get:()=> 'application/json'},
   json:async()=> url.href.endsWith('sign')
    ? {status:'OK',alg:'Ed25519',key_id:'demo-local',signature_b64:firma}
    : {status:'OK',valid:true}
  };
 };
 try{
  const r=await p6.firmarDocumento(mensaje,credenciales);
  assert.equal(r.sha256,crypto.createHash('sha256').update(mensaje).digest('hex'));
  assert.equal(r.signature_b64,firma);
  assert.equal(await p6.verificarDocumento(mensaje,r.signature_b64,credenciales),true);
  assert.equal(llamadas,2);
 }finally{global.fetch=old;}
});
test('rechaza firma inválida',async()=>{
 await assert.rejects(p6.verificarDocumento(mensaje,'xx',credenciales),/Firma/);
});
