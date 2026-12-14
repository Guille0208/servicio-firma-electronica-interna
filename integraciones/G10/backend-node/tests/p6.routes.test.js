'use strict';
// Estructura de rutas y autorización: Express/JWT simulados; no requiere MySQL.
const test=require('node:test');
const assert=require('node:assert/strict');
const Module=require('node:module');
const rutas=[];
const fakeRouter={use:(...items)=>rutas.push(['USE',...items]),
 post:(...items)=>rutas.push(['POST',...items]),
 get:(...items)=>rutas.push(['GET',...items])};
const auth=(_req,_res,next)=>next();
const controller={firmar:()=>{},verificar:()=>{},estado:()=>{}};
const actual=Module._load;
Module._load=function(request,parent,isMain){
 if(request==='express') return {Router:()=>fakeRouter};
 if(request==='../middleware/auth.middleware') return {verificarToken:auth};
 if(request==='../controllers/p6-integracion.controller') return controller;
 return actual.apply(this,arguments);
};
try{require('../src/routes/p6-integracion.routes');}finally{Module._load=actual;}

test('rutas de firma y verificación están detrás del middleware JWT y rol',()=>{
 const use=rutas.find(r=>r[0]==='USE');
 assert.ok(use);assert.equal(use[1],auth);assert.equal(typeof use[2],'function');
 for(const [method,url,handler] of [
  ['POST','/:id/p6/firmar/:tipo',controller.firmar],
  ['POST','/:id/p6/verificar/:tipo',controller.verificar],
  ['GET','/:id/p6/estado/:tipo',controller.estado]
 ]) assert.ok(rutas.some(r=>r[0]===method && r[1]===url && r[2]===handler));
});
test('un usuario sin rol Director recibe HTTP 403',()=>{
 const soloDirector=rutas[0][2];
 const casos=[undefined,null,'INVITADO','SECRETARIO','ADMINISTRADOR',''];
 for(const rol of casos){
  let nextCalled=false;
  const res={code:200,status(c){this.code=c;return this;},json(d){this.body=d;return this;}};
  soloDirector({usuario:{rol}},res,()=>{nextCalled=true;});
  assert.equal(nextCalled,false);assert.equal(res.code,403);
 }
});
test('rol DIRECTOR autoriza continuación',()=>{
 const soloDirector=rutas[0][2];let ok=false;
 soloDirector({usuario:{rol:'DIRECTOR'}}, {}, ()=>ok=true);
 assert.equal(ok,true);
});
