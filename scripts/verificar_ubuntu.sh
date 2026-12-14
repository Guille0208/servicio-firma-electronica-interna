#!/usr/bin/env bash
# Recopilar evidencia no sensible del núcleo de Sistemas Operativos.
set -u
OUT="${1:-$HOME/p6_evidencia_so_$(date +%Y%m%d_%H%M%S).txt}"
umask 077
{
 echo "P6 - evidencia del SO"; date -Iseconds; uname -a
 echo '== Servicios =='
 systemctl --user is-active p6-api.service p6-firmad.service || true
 systemctl --user is-enabled p6-api.service p6-firmad.service || true
 echo '== Configuración systemd (sin EnvironmentFile ni secretos) =='
 for s in p6-api.service p6-firmad.service; do
  echo "[$s]"
  systemctl --user show "$s" -p ActiveState -p SubState -p MainPID -p Restart -p NRestarts -p MemoryCurrent -p MemoryMax -p CPUUsageNSec -p CPUQuotaPerSecUSec -p ControlGroup -p FragmentPath || true
 done
 echo '== Puertos locales =='
 ss -ltn '( sport = :5050 or sport = :8056 )' || true
 echo '== /proc =='
 pid="$(systemctl --user show p6-api.service -p MainPID --value)"
 if [[ "$pid" =~ ^[1-9][0-9]*$ && -r "/proc/$pid/status" ]]; then
  grep -E '^(Name|State|VmRSS|VmPeak|Threads):' "/proc/$pid/status"
  echo '== cgroups =='
  cat "/proc/$pid/cgroup"
 fi
 echo '== Linger =='
 loginctl show-user "$(id -un)" -p Linger || true
 echo '== POSIX y sistema de archivos de credenciales =='
 for f in "$HOME/firma_electronica/firmad_prototipo/integracion_p6/.env.p6" "$HOME/.config/p6_ngrok/clave_g10.txt"; do
   if [[ -f "$f" ]]; then stat -c '%a %n' "$f"; fi
 done
 if [[ -n "${XDG_RUNTIME_DIR:-}" ]]; then findmnt -T "$XDG_RUNTIME_DIR" -no FSTYPE,TARGET || true; fi
} > "$OUT"
chmod 600 "$OUT"
echo "Evidencia guardada en: $OUT"
echo 'Antes de adjuntar al Classroom, revisa el archivo y borra rutas o datos que prefieras reservar.'
