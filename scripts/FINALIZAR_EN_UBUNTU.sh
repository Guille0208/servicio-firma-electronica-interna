#!/usr/bin/env bash
# Finalización CONTROLADA P6 <-> Esperanza Viva G10 en Ubuntu.
# Ejecutar desde este paquete una vez descomprimido. No imprime secretos.
set -euo pipefail
KIT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
G10="$HOME/firma_electronica/esperanza_viva_integracion/Paquete-Final-Integracion"
REPO="$HOME/firma_electronica/p6_publicacion"
PATCH="$KIT/integraciones/G10"
LOGS="$HOME/p6_evidencias_g10"

ayuda() {
 cat <<'TXT'
ETAPAS (ejecutar por separado y en este orden):
  --verificar       Diagnóstico no destructivo.
  --aplicar-g10     Con backend Express DETENIDO: respaldo, parche, migración y pareja G10 privada.
  --probar-g10      Con Express y P6 ACTIVOS: 16 tests, 3 pruebas reales y métricas G10.
  --incorporar-git  Copia docs, slides, scripts, systemd y parche G10 al repositorio P6 local.
  --zip-classroom   Cuando el commit esté publicado: ZIP completo del repositorio Git.
No cambia credenciales P6, no reinicia P6, no hace git push ni imprime contraseñas.
TXT
}
revisar_base(){
 [[ -f "$G10/backend-node/src/server.js" && -f "$G10/frontend-astro/src/pages/director/detalle/[id].astro" ]] || { echo 'FALTA: instalación Esperanza Viva G10 original en Ubuntu.' >&2; exit 1; }
}
revisar_repo(){ [[ -d "$REPO/.git" && -f "$REPO/src/firmad.c" ]] || { echo 'FALTA: repositorio original de P6 en p6_publicacion.' >&2; exit 1; }; }
mkdir -p "$LOGS"; chmod 700 "$LOGS"
case "${1:-}" in
 --verificar)
   revisar_base; revisar_repo
   echo '=== DOS PROYECTOS ==='; printf '%s\n%s\n' "$G10" "$REPO"
   echo '=== PUERTOS / SERVICIOS ==='; ss -ltn '( sport = :3010 or sport = :3000 or sport = :8056 or sport = :5050 )' || true
   systemctl --user is-active p6-firmad.service p6-api.service || true
   echo '=== ARCHIVOS PARCHE ==='; test -f "$PATCH/APLICAR_EN_UBUNTU.sh" && echo 'Parche G10: OK'
   echo '=== GIT ==='; git -C "$REPO" status -sb
   ;;
 --aplicar-g10)
   revisar_base
   # No modificar archivos mientras Express sirve la versión anterior.
   if ss -ltn '( sport = :3010 )' | grep -qE '[[:space:]]+[^[:space:]]*:3010[[:space:]]'; then
     echo 'DETENIDO: el backend sigue en puerto 3010. Presiona Ctrl+C en la terminal de npm run start y repite.' >&2; exit 2
   fi
   umask 077
   BAK="$(mktemp -d "$HOME/.config/esperanza-g10-final.XXXXXX")"
   cp -a "$G10/backend-node/src" "$BAK/backend_src"
   cp -a "$G10/frontend-astro/src/pages/director/detalle/[id].astro" "$BAK/detalle_original.astro"
   cp -p "$G10/backend-node/.env" "$BAK/backend.env"
   sudo mysqldump --single-transaction --quick --no-tablespaces app_esperanza_viva_integracion > "$BAK/mysql_antes.sql"
   [[ -s "$BAK/mysql_antes.sql" ]] || { echo 'El respaldo SQL está vacío. Cancelado.' >&2; exit 1; }
   grep -q '^-- Dump completed on ' "$BAK/mysql_antes.sql" || { echo 'El respaldo SQL quedó incompleto. Cancelado.' >&2; exit 1; }
   (cd "$BAK"; sha256sum mysql_antes.sql > mysql_antes.sha256; sha256sum -c mysql_antes.sha256)
   echo 'Respaldo verificado y protegido en: '"$BAK"
   # El instalador original verifica huellas y rechaza sobreescrituras imprevistas.
   # Si se instaló previamente este mismo parche, no forzar otra aplicación.
   if cmp -s "$G10/backend-node/src/server.js" "$PATCH/backend-node/src/server.js" && \
      cmp -s "$G10/frontend-astro/src/pages/director/detalle/[id].astro" "$PATCH/frontend-astro/src/pages/director/detalle/[id].astro"; then
     echo 'Parche G10 ya instalado; no se sobrescribió el código.'
   else
     bash "$PATCH/APLICAR_EN_UBUNTU.sh" --aplicar
   fi
   cp -n "$PATCH/backend-node/scripts/medir_g10_p6.js" "$G10/backend-node/scripts/medir_g10_p6.js"
   tablas="$(sudo mysql -N -e "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA='app_esperanza_viva_integracion' AND TABLE_NAME='firmas_p6'")"
   if [[ "$tablas" == '0' ]]; then
     sudo mysql app_esperanza_viva_integracion < "$G10/backend-node/migrations/20261213_firmas_p6.sql"
     echo 'Migración firmas_p6: aplicada.'
   elif [[ "$tablas" == '1' ]]; then echo 'Migración: tabla ya existe; no repetir.'
   else echo 'Estado MySQL inesperado' >&2; exit 1; fi
   python3 "$G10/backend-node/scripts/cargar_credenciales_p6_local.py"
   stat -c '%a %n' "$G10/backend-node/.env"
   echo 'PREPARADO: ahora reinicia Express con npm run start y mantén Astro y P6 activos.'
   ;;
 --probar-g10)
   revisar_base
   cd "$G10/backend-node"
   stamp="$(date +%Y%m%d_%H%M%S)"; logfile="$LOGS/validacion_g10_$stamp.log"
   # No mostrar secreto: el script interactivo oculta la clave del Director.
   bash scripts/validar_g10_vm.sh --integracion 2>&1 | tee "$logfile"
   chmod 600 "$logfile"
   echo '=== MÉTRICAS SOBRE PDF FICTICIO G10 ==='
   node scripts/medir_g10_p6.js 2>&1 | tee -a "$logfile"
   chmod 600 "$logfile"
   echo '=== EVIDENCIAS LINUX ==='
   bash "$KIT/scripts/verificar_ubuntu.sh" "$LOGS/estado_linux_$stamp.txt"
   echo "Pruebas y recursos documentados en $LOGS"
   ;;
 --incorporar-git)
   revisar_repo
   if [[ -n "$(git -C "$REPO" status --porcelain)" ]]; then
     echo 'DETENIDO: hay cambios locales en P6. Revisar git status antes de copiar documentación.' >&2;exit 3
   fi
   for d in docs slides systemd scripts integraciones/G10; do
     mkdir -p "$REPO/$d"
     cp -a "$KIT/$d/." "$REPO/$d/"
   done
   cp "$KIT/README.md" "$REPO/README_ENTREGA_G10.md"
   cp "$KIT/MATRIZ_RUBRICA_G10.md" "$REPO/docs/MATRIZ_RUBRICA_G10.md"
   echo 'Archivos copiados. Aún NO se hizo commit ni push.'
   git -C "$REPO" status -sb
   echo 'Revisa diferencias y posibles datos privados antes de publicar.'
   ;;
 --zip-classroom)
   revisar_repo; cd "$REPO"
   [[ -z "$(git status --porcelain)" ]] || { echo 'DETENIDO: repo con cambios sin commit' >&2; exit 2; }
   for f in src/firmad.c docs/Informe_Tecnico_P6_G10_UNAMBA.pdf slides/P6_Sustentacion_G10_UNAMBA.pdf scripts/setup.sh systemd/p6-api.service integraciones/G10/backend-node/src/services/p6.service.js; do
     git ls-files --error-unmatch "$f" >/dev/null 2>&1 || { echo "FALTA ARCHIVO VERSIONADO: $f" >&2; exit 3; }
   done
   secretos="$(git ls-files | grep -Ei '(^|/)(\.env$|\.env\.p6$|clave_g10\.txt$|clave_g2\.txt$|private\.pem$|.*\.key$)' || true)"
   [[ -z "$secretos" ]] || { echo 'DETENIDO: rutas sensibles versionadas (se omiten sus nombres)' >&2; exit 4; }
   A="$HOME/P6_G10_Classroom_$(date +%Y%m%d_%H%M).zip"
   git archive --format=zip HEAD -o "$A"
   unzip -tq "$A" >/dev/null
   echo "ZIP COMPLETO VALIDADO: $A"
   echo 'Este ZIP representa el commit local HEAD; confirma que también se publicó en GitHub.'
   ;;
 *) ayuda;;
esac
