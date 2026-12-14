'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const { performance } = require('node:perf_hooks');

const pdf = fs.readFileSync(process.argv[2]);
assert.equal(pdf.subarray(0, 5).toString('ascii'), '%PDF-');
const modified = Buffer.concat([pdf, Buffer.from('\n% cambio en copia de prueba\n')]);
const keys = crypto.generateKeyPairSync('ed25519'); // Exclusivamente en memoria de esta prueba.
const iterations = 1000;

function measure(operation) {
  for (let i = 0; i < 50; i++) operation();
  const cpuStart = process.cpuUsage();
  const rssStart = process.memoryUsage.rss();
  const samples = [];
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    operation();
    samples.push(performance.now() - start);
  }
  const rssEnd = process.memoryUsage.rss();
  const cpu = process.cpuUsage(cpuStart);
  samples.sort((a, b) => a - b);
  return {
    mediana_ms: +((samples[499] + samples[500]) / 2).toFixed(5),
    p95_ms: +samples[949].toFixed(5),
    cpu_total_ms: (cpu.user + cpu.system) / 1000,
    rss_inicial_bytes: rssStart,
    rss_final_bytes: rssEnd
  };
}

const sign = () => crypto.sign(null, pdf, keys.privateKey);
const signature = sign();
assert.equal(signature.length, 64);
assert.equal(crypto.verify(null, pdf, keys.publicKey, signature), true);
assert.equal(crypto.verify(null, modified, keys.publicKey, signature), false);

console.log(JSON.stringify({
  fecha_utc: new Date().toISOString(),
  entorno: `${os.platform()} ${os.release()}, Node.js ${process.version}`,
  alcance: 'Primitivas criptográficas en un proceso local, sin HTTP ni MySQL',
  repeticiones_por_operacion: iterations,
  documento_ficticio_bytes: pdf.length,
  original_valido: true,
  copia_modificada_valida: false,
  sha256: measure(() => crypto.createHash('sha256').update(pdf).digest()),
  firmar_ed25519: measure(sign),
  verificar_ed25519: measure(() => assert.equal(crypto.verify(null, pdf, keys.publicKey, signature), true))
}, null, 2));
