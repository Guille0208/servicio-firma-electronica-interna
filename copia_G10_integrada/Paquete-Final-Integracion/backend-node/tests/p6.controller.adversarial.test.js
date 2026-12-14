'use strict';
// Verificaciones negativas con MySQL/P6 simulados. No se modifican archivos reales.
const test=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const bytes=fs.readFileSync(path.join(__dirname,'../uploads/dni_demo_ficticio.pdf'));
const sha=crypto.createHash('sha256').update(bytes).digest('hex');
const firma=Buffer.alloc(64,17).toString('base64');
let dbFirma=null, archivo='dni_demo_ficticio.pdf', llamadasFirmar=0, llamadasVerificar=0;
const db={query:async(sql,args=[])=>{
 if (sql.includes('FROM solicitudes')) return [[{numero_expediente:'EXP-2026-000001',archivo}]];
 if (sql.startsWith('INSERT INTO firmas_p6')) {
  dbFirma={id:(dbFirma?.id||0)+1,sha256:args[3],firma_b64:args[4],key_id:args[6],algoritmo:args[5]};
  return [{insertId:dbFirma.id}];
 }
 if (sql.includes('FROM firmas_p6')) return [dbFirma?[dbFirma]:[]];
 throw new Error('SQL inesperado');
}};
const p6={
 firmarDocumento:async b=>{llamadasFirmar++;return {signature_b64:firma,sha256:crypto.createHash('sha256').update(b).digest('hex'),alg:'Ed25519',key_id:'laboratorio'};},
 verificarDocumento:async (b,s)=>{llamadasVerificar++;return b.equals(bytes)&&s===firma;}
};
const orig=Module._load;
Module._load=function(request,parent,isMain){
 if(request==='../config/db') return db;
 if(request==='../services/p6.service') return p6;
 return orig.apply(this,arguments);
};
let controller;
try{controller=require('../src/controllers/p6-integracion.controller');}finally{Module._load=orig;}
const req=(id='1',tipo='dni')=>({params:{id,tipo},usuario:{usuario:'director_demo',rol:'DIRECTOR'}});
const res=()=>({statusCode:200,body:{},status(code){this.statusCode=code;return this;},json(data){this.body=data;return this;}});
const reset=()=>{dbFirma=null;archivo='dni_demo_ficticio.pdf';llamadasFirmar=0;llamadasVerificar=0;};

test('validación de parámetros y nombre de adjunto impide traversal',async()=>{
 reset();
 for(const params of [req('0'),req('-1'),req('../etc/passwd'),req('1','../../private'),req('1','__proto__')]){
  const r=res();await controller.firmar(params,r); assert.equal(r.statusCode,400);
 }
 archivo='../otro.pdf';const r=res();await controller.firmar(req(),r);assert.equal(r.statusCode,404);
 assert.equal(llamadasFirmar,0);
});
test('no reporta válida una firma ausente',async()=>{
 reset(); const r=res();await controller.verificar(req(),r); assert.equal(r.statusCode,404);
});
test('firma repetida solo se reutiliza si la firma previa se verifica',async()=>{
 reset();const a=res();await controller.firmar(req(),a);assert.equal(a.statusCode,201);
 const b=res();await controller.firmar(req(),b);
 assert.equal(b.statusCode,200); assert.equal(b.body.reutilizada,true);
 assert.equal(llamadasFirmar,1);assert.equal(llamadasVerificar,1);
 dbFirma.firma_b64=Buffer.alloc(64,19).toString('base64');
 const c=res();await controller.firmar(req(),c);
 assert.equal(c.statusCode,201);assert.equal(c.body.reutilizada,false);
 assert.equal(llamadasFirmar,2);
});
test('validación final incluye hash persistido además de criptografía',async()=>{
 reset();await controller.firmar(req(),res());
 assert.equal(dbFirma.sha256,sha);
 dbFirma.sha256='f'.repeat(64);
 const r=res();await controller.verificar(req(),r);
 assert.equal(r.statusCode,200);assert.equal(r.body.hash_coincide,false);assert.equal(r.body.valid,false);
});
