#!/usr/bin/env bash
set -euo pipefail
umask 077
archive="${1:-$HOME/p6-revision-20261214/g10.tgz}"
actual="$HOME/firma_electronica/esperanza_viva_integracion/Paquete-Final-Integracion/backend-node"
out="$HOME/p6-cierre-g10/evidencias"
mkdir -p "$out"
work=$(mktemp -d "$HOME/p6-comparacion.XXXXXXXX")
before_pid=""
cleanup() {
  if [[ -n "$before_pid" ]]; then
    kill "$before_pid" 2>/dev/null || true
    wait "$before_pid" 2>/dev/null || true
  fi
  rm -rf -- "$work"
}
trap cleanup EXIT

gzip -t "$archive"
[[ -z $(ss -H -ltn 'sport = :13010') ]] || { echo "Puerto de control ocupado" >&2; exit 1; }
tar -xzf "$archive" -C "$work" ./backend-node/.env ./backend-node/src
ln -s "$actual/node_modules" "$work/backend-node/node_modules"
# La copia de control se ejecuta solo en loopback y usa el GET de salud.
sed -i "s/const HOST = '0.0.0.0'/const HOST = '127.0.0.1'/" "$work/backend-node/src/server.js"
(
  cd "$work/backend-node"
  exec env PORT=13010 node src/server.js
) > "$work/arranque.log" 2>&1 &
before_pid=$!
for (( poll=0; poll<30; poll++ )); do
  if curl -fsS -o /dev/null http://127.0.0.1:13010/api/health 2>/dev/null; then break; fi
  kill -0 "$before_pid"
  sleep 0.15
done

after_pid=$(ss -H -ltnp 'sport = :3010' | grep -oP 'pid=\K[0-9]+' | head -n1)
[[ "$after_pid" =~ ^[0-9]+$ ]]
python3 - "$before_pid" "$after_pid" <<'PY' | tee "$out/comparacion-express.log"
import json
import os
from pathlib import Path
import statistics
import sys
import time
from urllib.request import urlopen

targets = [('Antes', 13010, int(sys.argv[1])), ('Después', 3010, int(sys.argv[2]))]
samples = {label: [] for label, _, _ in targets}
hz = os.sysconf('SC_CLK_TCK')

def cpu(pid):
    stat = Path(f'/proc/{pid}/stat').read_text().rpartition(') ')[2].split()
    return int(stat[11]) + int(stat[12])

def rss(pid):
    for line in Path(f'/proc/{pid}/status').read_text().splitlines():
        if line.startswith('VmRSS:'):
            return int(line.split()[1])
    raise RuntimeError('VmRSS no disponible')

def health(port):
    t = time.perf_counter_ns()
    with urlopen(f'http://127.0.0.1:{port}/api/health', timeout=5) as res:
        assert res.status == 200 and json.load(res)['status'] == 'ok'
    return (time.perf_counter_ns() - t) / 1e6

for _, port, _ in targets:
    for _ in range(10):
        health(port)

start = {label: (cpu(pid), rss(pid)) for label, _, pid in targets}
for round_number in range(80):
    for label, port, _ in (targets if round_number % 2 == 0 else targets[::-1]):
        samples[label].append(health(port))

print('Comparación real del mismo GET /api/health, 80 respuestas HTTP 200 por versión.')
print('Control: copia original del respaldo. Después: Express con G10/P6 en 3010.')
for label, _, pid in targets:
    values = sorted(samples[label])
    print(f'{label}: mediana={statistics.median(values):.4f} ms, p95={values[75]:.4f} ms, '
          f'CPU_delta={1000 * (cpu(pid) - start[label][0]) / hz:.0f} ms, '
          f'RSS_pre={start[label][1]} KiB, RSS_post={rss(pid)} KiB.')
PY
