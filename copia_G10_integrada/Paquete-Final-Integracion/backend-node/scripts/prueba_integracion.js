'use strict';
// Prueba de integración real desde Node hacia Express/P6; no guarda secretos.
const { stdin: input, stdout: output } = require('node:process');
// Lectura de contraseña sin eco; no se imprime ni se almacena.
async function leerClavePrivada() {
  if (!input.isTTY || typeof input.setRawMode !== 'function') {
    throw new Error('Ejecuta esta prueba desde una terminal interactiva de Ubuntu');
  }
  output.write('Contraseña de director_demo (no se muestra): ');
  return new Promise((resolve, reject) => {
    let clave = '';
    input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');
    function limpiar() {
      input.off('data', capturar);
      input.setRawMode(false);
      input.pause();
      output.write('\n');
    }
    function capturar(tecla) {
      if (tecla === '\r' || tecla === '\n') {
        limpiar(); resolve(clave); return;
      }
      if (tecla === '\u0003') {
        limpiar(); reject(new Error('Prueba cancelada')); return;
      }
      if (tecla === '\u007f' || tecla === '\b') { clave = clave.slice(0,-1); return; }
      if (tecla.length === 1 && tecla >= ' ' && clave.length < 256) clave += tecla;
    }
    input.on('data', capturar);
  });
}
async function run() {
  const clave = await leerClavePrivada();
  const api = 'http://127.0.0.1:3010/api';
  const loginResp = await fetch(api + '/auth/login', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ usuario: 'director_demo', contrasena: clave, rol: 'DIRECTOR' }),
    signal: AbortSignal.timeout(8000)
  });
  const sesion = await loginResp.json();
  if (!loginResp.ok || !sesion.token) throw new Error(`Login falló (HTTP ${loginResp.status})`);
  const headers = { Authorization: `Bearer ${sesion.token}` };
  const pruebas = [];
  async function pedir(nombre, metodo, ruta, evaluar) {
    const r = await fetch(api + ruta, {method:metodo,headers,signal:AbortSignal.timeout(20000)});
    const d = await r.json();
    const ok = evaluar(r.status, d);
    pruebas.push(ok);
    console.log(`${nombre}: ${ok ? 'OK' : 'FALLO'} (HTTP ${r.status})`);
  }
  await pedir('Estado anterior', 'GET', '/solicitudes/1/p6/estado/dni', (s,d)=>s===200 && d.status==='OK');
  await pedir('Firmar PDF', 'POST', '/solicitudes/1/p6/firmar/dni', (s,d)=>(s===201||s===200)&&d.firmada===true);
  await pedir('Verificar PDF', 'POST', '/solicitudes/1/p6/verificar/dni', (s,d)=>s===200&&d.valid===true&&d.hash_coincide===true);
  console.log(`RESULTADO: ${pruebas.filter(Boolean).length}/${pruebas.length}`);
  if (pruebas.some(x=>!x)) process.exitCode=1;
}
run().catch(e=>{console.error('Error de integración:',e.message);process.exitCode=1;});
