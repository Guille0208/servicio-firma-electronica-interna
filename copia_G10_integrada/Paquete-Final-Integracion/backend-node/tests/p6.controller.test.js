'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const fixture = fs.readFileSync(path.join(__dirname, '../uploads/dni_demo_ficticio.pdf'));
const h = crypto.createHash('sha256').update(fixture).digest('hex');
const fakeSig = Buffer.alloc(64,3).toString('base64');
let saved = null;
const stubDB = {query: async (sql,args=[])=>{
 if (sql.includes('FROM solicitudes')) return [[{numero_expediente:'EXP-2026-000001', archivo:'dni_demo_ficticio.pdf'}]];
 if (sql.startsWith('INSERT INTO firmas_p6')){
  saved={id:1,sha256:args[3],firma_b64:args[4],key_id:args[6],algoritmo:args[5]};return [{insertId:1}];
 }
 if (sql.includes('FROM firmas_p6')) return [saved?[saved]:[]];
 throw new Error('SQL inesperado: '+sql);
}};
const stubP6={
 firmarDocumento:async b=>({signature_b64:fakeSig,sha256:crypto.createHash('sha256').update(b).digest('hex'),alg:'Ed25519',key_id:'demo-local'}),
 verificarDocumento:async (b,firma)=>Buffer.compare(b,fixture)===0 && firma===fakeSig
};
const originalLoad=Module._load;
Module._load=function(request,parent,isMain){
 if(request==='../config/db')return stubDB;
 if(request==='../services/p6.service')return stubP6;
 return originalLoad.apply(this,arguments);
};
let c;
try{c=require('../src/controllers/p6-integracion.controller');}finally{Module._load=originalLoad;}
function req(id='1',tipo='dni'){return {params:{id,tipo},usuario:{usuario:'director_demo',rol:'DIRECTOR'}};}
function res(){return {statusCode:200, body:null, status(n){this.statusCode=n;return this;},json(body){this.body=body;return this;}};}
test('firmar registra firma separada sin modificar el PDF original',async()=>{
 saved=null;const copia=fs.readFileSync(path.join(__dirname,'../uploads/dni_demo_ficticio.pdf'));
 const r=res();await c.firmar(req(),r);
 assert.equal(r.statusCode,201);assert.equal(r.body.firmada,true);assert.equal(saved.sha256,h);
 assert.deepEqual(fs.readFileSync(path.join(__dirname,'../uploads/dni_demo_ficticio.pdf')),copia);
});
test('verificar firma existente',async()=>{
 assert.ok(saved);const r=res();await c.verificar(req(),r);
 assert.equal(r.statusCode,200);assert.equal(r.body.valid,true);
 assert.equal(r.body.hash_coincide,true);
});
test('no firma si id del expediente es inválido',async()=>{
 const r=res();await c.firmar(req('../etc/passwd'),r);assert.equal(r.statusCode,400);
});
test('estado indica si existe firma en BD',async()=>{
 const r=res();await c.estado(req(),r);assert.equal(r.statusCode,200);
 assert.equal(r.body.firmada,true);
});
