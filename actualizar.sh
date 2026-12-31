#!/usr/bin/env bash
# Regenera aportaciones.js con todas las PR fusionadas. Necesita gh con la sesión iniciada.
set -euo pipefail
cd "$(dirname "$0")"

YO=leofdezzz
MIOS="repo:$YO/calco repo:$YO/launch repo:$YO/qtask repo:$YO/claude-duo"
hasta=$(date -u +%Y-%m-%dT%H:%M:%SZ)

# buscar "<consulta>" "<filtro jq>": recorre todas las páginas
buscar() {
  local p total
  total=$(gh api -X GET search/issues -f q="$1" -f per_page=1 --jq .total_count)
  for ((p = 1; (p - 1) * 100 < total; p++)); do
    gh api -X GET search/issues -f q="$1" -f sort=created -f order=asc -f per_page=100 -f page=$p --jq "$2"
  done
}

prs=$(buscar "is:pr is:merged author:$YO -user:$YO" \
  '.items[] | [(.repository_url | sub(".*/repos/"; "")), .number, .title] | "    " + tojson + ","')
gente=$(buscar "is:pr is:merged -author:$YO $MIOS" \
  '.items[] | select(.user.type == "User") | [(.repository_url | sub(".*/"; "")), .number, .user.login] | "    " + tojson + ","')

cat > aportaciones.js <<FIN
// Lo genera actualizar.sh. No hace falta tocarlo a mano.
window.APORTACIONES = {
  hasta: "$hasta",
  // PR mías fusionadas en proyectos de otros: [repositorio, número, título]
  prs: [
$prs
  ],
  // PR de otras personas fusionadas en mis proyectos: [proyecto, número, autor]
  gente: [
$gente
  ],
};
FIN
echo "$(grep -c / <<<"$prs") PR mías y $(wc -l <<<"$gente") de otras personas"
