#!/usr/bin/env bash
# PRUEBA DE FALLA REAL: interrumpe el proceso P6. Ejecutar solo en DEMO LOCAL.
set -euo pipefail
if [[ "${1:-}" != '--confirmar' ]]; then
 echo 'Este comando enviaría SIGKILL al proceso principal de una unidad P6.'
 echo 'Asegúrate de no tener una demostración o integración externa en curso.'
 echo 'Uso: ./scripts/probar_recuperacion.sh --confirmar [p6-api.service|p6-firmad.service]'
 exit 0
fi
service="${2:-p6-api.service}"
case "$service" in
 p6-api.service|p6-firmad.service) ;;
 *) echo 'Unidad fuera del alcance de P6' >&2; exit 2;;
esac
inicio=$(systemctl --user show "$service" -p MainPID --value)
[[ "$inicio" =~ ^[1-9][0-9]*$ ]] || { echo 'PID inválido: no se ejecutó kill'; exit 1; }
echo "PID antes: $inicio"
inicio_ms=$(date +%s%3N)
systemctl --user kill --kill-whom=main --signal=SIGKILL "$service"
for (( intento=0; intento<100; intento++ )); do
 nuevo=$(systemctl --user show "$service" -p MainPID --value)
 estado=$(systemctl --user is-active "$service" || true)
 if [[ "$estado" == 'active' && "$nuevo" =~ ^[1-9][0-9]*$ && "$inicio" != "$nuevo" ]]; then
  break
 fi
 sleep 0.2
done
echo "PID después: $nuevo"
echo "Estado: $estado"
systemctl --user show "$service" -p NRestarts -p Restart -p ActiveState
if [[ "$estado" != 'active' || "$inicio" == "$nuevo" || ! "$nuevo" =~ ^[1-9][0-9]*$ ]]; then exit 1; fi
echo "Tiempo hasta observar nuevo PID activo (ms): $(($(date +%s%3N) - inicio_ms))"
echo 'Recuperación tras SIGKILL: COMPROBADA'
