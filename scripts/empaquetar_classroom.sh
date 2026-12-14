#!/usr/bin/env bash
# Empaqueta el repositorio P6 REAL, después de copiar el complemento a su raíz.
set -euo pipefail
ROOT="${1:-$HOME/firma_electronica/p6_publicacion}"
[[ -d "$ROOT/.git" ]] || { echo 'No se encontró un repositorio Git en esa ruta' >&2; exit 1; }
cd "$ROOT"
if [[ -n "$(git status --porcelain)" ]]; then
 echo 'Hay cambios sin commit; revisar git status antes de congelar la entrega.' >&2
 exit 1
fi
ARCHIVO="$HOME/P6_Entrega_Classroom_$(date +%Y%m%d).zip"
# git archive incluye solo archivos versionados, por eso omite .env.p6 y claves locales.
git archive --format=zip --output="$ARCHIVO" HEAD
printf 'ZIP listo: %s\n' "$ARCHIVO"
echo 'Verifica que el ZIP contiene src/, systemd/, scripts/, docs/ y slides/.'
