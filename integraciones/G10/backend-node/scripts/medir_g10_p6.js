'use strict';
// Medición real de G10 -> P6. Requiere backend-node/.env configurado para G10.
// No muestra token, clave ni firma; usa el PDF ficticio y deja CSV y JSON privados.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { performance } = require('node:perf_hooks');
const { execFileSync } = require('node:child_process');
require('dotenv').config();
const { firmarDocumento, verificarDocumento } = require('../src/services/p6.service');
const entrada = path.join(__dirname, '../uploads/dni_demo_ficticio.pdf');
const N=12;
function msec(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return {
    min_ms: sorted[0],
    media_ms: sorted.reduce((a, b) => a + b, 0) / sorted.length,
    mediana_ms: sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2,
    max_ms: sorted[sorted.length - 1]
  };
}
const rnd = n => Math.round(n*1000)/1000;
function informacionSystemd(servicio) {
  try {
    const texto=execFileSync('systemctl',['--user','show',servicio,'-p','ActiveState','-p','MainPID','-p','MemoryCurrent','-p','CPUUsageNSec','-p','ControlGroup','-p','NRestarts'],{encoding:'utf8',timeout:5000});
    return Object.fromEntries(texto.trim().split('\n').filter(Boolean).map(l=>l.split(/=(.*)/s).slice(0,2)));
  } catch {return { error:'No se pudo consultar '+servicio };}
}
async function main() {
  if (process.env.P6_BASE_URL && !/^https:\/\//.test(process.env.P6_BASE_URL) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\/?$/.test(process.env.P6_BASE_URL)) throw Error('URL P6 insegura');
  const doc=fs.readFileSync(entrada); if (!doc.subarray(0,5).equals(Buffer.from('%PDF-'))) throw Error('No parece ser PDF de prueba');
  const tiempos={hash_sha256_ms:[], firma_p6_ms:[], verificacion_p6_ms:[]};
  for (let i=0;i<N;i++) {
    let t=performance.now();crypto.createHash('sha256').update(doc).digest();tiempos.hash_sha256_ms.push(performance.now()-t);
    t=performance.now();const firma=await firmarDocumento(doc);tiempos.firma_p6_ms.push(performance.now()-t);
    t=performance.now();const valida=await verificarDocumento(doc,firma.signature_b64);tiempos.verificacion_p6_ms.push(performance.now()-t);
    if(valida!==true)throw Error('Una verificación devolvió invalid');
  }
  const salida=path.join(os.homedir(),'p6_evidencias_g10');fs.mkdirSync(salida,{recursive:true,mode:0o700});
  const marca=new Date().toISOString().replace(/[:.]/g,'-');
  const resumen={fecha:new Date().toISOString(),origen:'Ubuntu del usuario, si se ejecuta allí',documento:'dni_demo_ficticio.pdf',iteraciones:N,tamanio_bytes:doc.length,
    nota:'SHA256 solo no equivale a firma Ed25519. No interpretar como mejora automática de velocidad.',
    mediciones:Object.fromEntries(Object.entries(tiempos).map(([k,v])=>[k,Object.fromEntries(Object.entries(msec(v)).map(([n,x])=>[n,rnd(x)]))])),
    systemd:{'p6-api.service':informacionSystemd('p6-api.service'),'p6-firmad.service':informacionSystemd('p6-firmad.service')}};
  const json=path.join(salida,'metricas_g10_'+marca+'.json');const csv=path.join(salida,'metricas_g10_'+marca+'.csv');
  fs.writeFileSync(json,JSON.stringify(resumen,null,2),{mode:0o600});
  fs.writeFileSync(csv,['iteracion,hash_sha256_ms,firma_p6_ms,verificacion_p6_ms',...Array.from({length:N},(_,i)=>[i+1,rnd(tiempos.hash_sha256_ms[i]),rnd(tiempos.firma_p6_ms[i]),rnd(tiempos.verificacion_p6_ms[i])].join(','))].join('\n')+'\n',{mode:0o600});
  console.log('MEDICIÓN REAL G10/P6: '+N+'/'+N+' originales verificados');
  for(const [k,v] of Object.entries(resumen.mediciones))console.log(k+' mediana='+v.mediana_ms+' ms media='+v.media_ms+' ms max='+v.max_ms+' ms');
  console.log('CSV y JSON privados en '+salida+'; no imprimir secretos.');
}
main().catch(e=>{console.error('MEDICIÓN FALLIDA: '+e.message);process.exitCode=1;});
