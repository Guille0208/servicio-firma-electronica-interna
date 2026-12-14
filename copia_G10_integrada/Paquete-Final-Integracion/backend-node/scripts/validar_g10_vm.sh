#!/usr/bin/env bash
# Autocomprobación de Esperanza Viva (G10) en Ubuntu. No imprime secretos.
# Uso: bash scripts/validar_g10_vm.sh [--integracion]
set -euo pipefail
cd "$(dirname "$0")/.."
echo '=== 1. VERSION DE NODE ==='
node --version

echo '=== 2. SINTAXIS DE ARCHIVOS P6 ==='
for f in src/services/p6.service.js src/controllers/p6-integracion.controller.js \
         src/routes/p6-integracion.routes.js src/server.js scripts/prueba_integracion.js; do
  node --check "$f"
  echo "OK: $f"
done

echo '=== 3. PRUEBAS AUTOMÁTICAS SIN BASE DE DATOS REAL ==='
node --test tests/*.test.js

echo '=== 4. ARCHIVO PDF FICTICIO ==='
if [[ -s uploads/dni_demo_ficticio.pdf ]] && [[ "$(head -c 5 uploads/dni_demo_ficticio.pdf)" = '%PDF-' ]]; then
  echo 'OK: documento ficticio localizado'
else
  echo 'ERROR: no se encontró el PDF de prueba' >&2; exit 1
fi

echo '=== 5. VARIABLES P6 PRIVADAS ==='
python3 - <<'PY'
from pathlib import Path
p=Path('.env')
if not p.is_file(): raise SystemExit('FALTA backend-node/.env')
s=p.read_text(encoding='utf-8')
d={}
for l in s.splitlines():
 if '=' in l and not l.lstrip().startswith('#'):
  k,v=l.split('=',1);d[k.strip()]=v.strip().strip('"\'')
for k in ('P6_G10_TOKEN','P6_G10_EDGE_KEY'):
 if len(d.get(k,''))<32 or d[k].startswith('CAMBIAR_'):
  raise SystemExit(f'FALTA CREDENCIAL: {k}')
print('OK: pareja G10 disponible sin mostrar valores')
PY

echo '=== 6. BASE DE DATOS Y MIGRACIÓN ==='
if sudo mysql -N -e "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA='app_esperanza_viva_integracion' AND TABLE_NAME='firmas_p6'" | grep -qx 1; then
  echo 'OK: tabla firmas_p6 creada'
else
  echo 'FALTA: ejecutar migración 20261213_firmas_p6.sql' >&2; exit 1
fi

echo '=== 7. SERVICIOS Y HTTP LOCAL ==='
systemctl --user is-active p6-api.service p6-firmad.service
curl --fail --silent --show-error --max-time 5 http://127.0.0.1:3010/api/health >/dev/null
echo 'OK: Express /api/health'

echo '=== 8. P6 AUTENTICADO CON PAREJA G10 ==='
python3 - <<'PY'
from pathlib import Path
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.parse import urlsplit
p={}
for line in Path('.env').read_text(encoding='utf-8').splitlines():
 if '=' in line and not line.lstrip().startswith('#'):
  k,v=line.split('=',1);p[k.strip()]=v.strip().strip('"\'')
url=p.get('P6_BASE_URL','http://127.0.0.1:8056').rstrip('/')+'/api/v1/health'
partes=urlsplit(url)
local=partes.hostname in ('127.0.0.1','localhost','::1')
if partes.scheme!='https' and not (partes.scheme=='http' and local):
 raise SystemExit('ERROR: se exige HTTPS si P6 no está en localhost')
class NoRedirigir(HTTPRedirectHandler):
 def redirect_request(self,req,fp,code,msg,hdrs,newurl):
  raise SystemExit('ERROR: P6 redirigió la solicitud; no se enviarán tokens a otro destino')
opener=build_opener(NoRedirigir())
req=Request(url,headers={'Authorization':'Bearer '+p['P6_G10_TOKEN'],'X-P6-Edge-Key':p['P6_G10_EDGE_KEY']})
with opener.open(req,timeout=12) as response:
 if response.status!=200: raise SystemExit('FALLO: P6 no respondió HTTP 200')
print('OK: P6 responde HTTP 200 con G10')
PY

if [[ "${1:-}" == '--integracion' ]]; then
  echo '=== 9. PRUEBA REAL DEL DIRECTOR (PIDE SU CONTRASEÑA SIN MOSTRARLA) ==='
  node scripts/prueba_integracion.js
else
  echo '=== FIN DEL PRECHEQUEO ==='
  echo 'Para probar MySQL+Express+P6 reales: bash scripts/validar_g10_vm.sh --integracion'
fi
