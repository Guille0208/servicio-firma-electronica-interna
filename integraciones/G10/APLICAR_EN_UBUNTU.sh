#!/usr/bin/env bash
# Copia únicamente el parche P6 al proyecto que ya se ejecuta en Ubuntu.
# No borra ni modifica .env, uploads, node_modules ni MySQL.
set -euo pipefail
if [[ "${1:-}" != '--aplicar' ]]; then
  echo 'Modo seguro: no se hizo ningún cambio.'
  echo 'Revisa INTEGRACION_P6_LEER_PRIMERO.md.'
  echo 'Cuando cierres el backend Express: bash APLICAR_EN_UBUNTU.sh --aplicar'
  exit 0
fi
PAQUETE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="$HOME/firma_electronica/esperanza_viva_integracion/Paquete-Final-Integracion"
SRC_SERVER="$DEST/backend-node/src/server.js"
SRC_ASTRO="$DEST/frontend-astro/src/pages/director/detalle/[id].astro"
[[ -f "$SRC_SERVER" && -f "$SRC_ASTRO" ]] || { echo 'No se encontró Esperanza Viva en la ruta esperada.' >&2; exit 1; }
# Verifica archivos originales para no pisar cambios locales de otro compañero.
sha_server=$(sha256sum "$SRC_SERVER" | awk '{print $1}')
sha_astro=$(sha256sum "$SRC_ASTRO" | awk '{print $1}')
if [[ "$sha_server" != '185f970dc07be13e711af29d2e0e4242cd76ad3442fe475de5e52ba3083e1482' || "$sha_astro" != 'cd947bb72e3b48331b9d69a84d19baa2af5b2dd9ada3cc686479d54ef8dde348' ]]; then
  echo 'DETENIDO: server.js o detalle/[id].astro son diferentes al ZIP original.' >&2
  echo 'No se sobrescribió nada. Compara los archivos antes de fusionar el parche.' >&2
  exit 2
fi
umask 077
RESPALDO=$(mktemp -d "$HOME/.config/esperanza-p6-parche.XXXXXX")
cp -a "$DEST/backend-node/src" "$RESPALDO/backend_src"
cp -a "$SRC_ASTRO" "$RESPALDO/detalle_preparche.astro"
echo 'Respaldo privado del código: '$RESPALDO
ARCHIVOS=(
 'backend-node/src/server.js'
 'backend-node/src/services/p6.service.js'
 'backend-node/src/controllers/p6-integracion.controller.js'
 'backend-node/src/routes/p6-integracion.routes.js'
 'backend-node/migrations/20261213_firmas_p6.sql'
 'backend-node/scripts/prueba_integracion.js'
 'backend-node/scripts/cargar_credenciales_p6_local.py'
 'backend-node/tests/p6.service.test.js'
 'backend-node/tests/p6.controller.test.js'
 'backend-node/tests/p6.http-local.test.js'
 'backend-node/tests/p6.routes.test.js'
 'backend-node/tests/p6.controller.adversarial.test.js'
 'backend-node/scripts/validar_g10_vm.sh'
 'frontend-astro/src/pages/director/detalle/[id].astro'
)
for f in "${ARCHIVOS[@]}"; do
 mkdir -p "$(dirname "$DEST/$f")"
 cp -- "$PAQUETE/$f" "$DEST/$f"
done
chmod 600 "$DEST/backend-node/scripts/cargar_credenciales_p6_local.py"
chmod 755 "$DEST/backend-node/scripts/validar_g10_vm.sh"
echo 'Archivos P6 añadidos al backend y al detalle Astro.'
echo 'NO se importó MySQL y NO se reinició Express.'
echo 'Sigue los pasos de INTEGRACION_P6_LEER_PRIMERO.md para migración, credenciales y pruebas.'
