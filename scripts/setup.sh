#!/usr/bin/env bash
# Entrega P6: instalación controlada de unidades de usuario en Ubuntu.
# No genera ni muestra claves, no reinicia servicios sin --start.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ORIGEN="$HOME/firma_electronica/firmad_prototipo"
DESTINO="$HOME/.config/systemd/user"
if [[ "${1:-}" != "--install" && "${1:-}" != "--start" ]]; then
  echo "Uso: ./scripts/setup.sh --install | --start"
  echo "--install copia las unidades si no existen y recarga systemd."
  echo "--start habilita y arranca (solo si antes validaste configuración)."
  exit 0
fi
for f in "$ORIGEN/firmad" "$ORIGEN/integracion_p6/api.py" \
 "$ORIGEN/integracion_p6/.env.p6" "$HOME/.config/p6_ngrok/clave_g10.txt" \
 "$HERE/systemd/p6-api.service" "$HERE/systemd/p6-firmad.service"; do
  [[ -e "$f" ]] || { echo "No existe: $f" >&2; exit 1; }
done
for conf in "$ORIGEN/integracion_p6/.env.p6" "$HOME/.config/p6_ngrok/clave_g10.txt"; do
  stat -c '%a %n' "$conf"
  [[ -O "$conf" && "$(stat -c '%a' "$conf")" =~ ^(400|600)$ ]] || {
    echo "Revise propietario y permisos privados antes de continuar: $conf" >&2
    exit 1
  }
done
mkdir -p "$DESTINO"
for unit in p6-firmad.service p6-api.service; do
  if [[ -e "$DESTINO/$unit" ]]; then
    echo "EXISTENTE: $DESTINO/$unit (no sobrescrito)"
  else
    install -m 644 "$HERE/systemd/$unit" "$DESTINO/$unit"
    echo "INSTALADO: $unit"
  fi
done
systemctl --user daemon-reload
if [[ "${1}" == "--start" ]]; then
  systemctl --user enable --now p6-firmad.service p6-api.service
  systemctl --user is-active p6-firmad.service p6-api.service
else
  echo "Unidades disponibles; no se iniciaron ni reiniciaron servicios."
fi
