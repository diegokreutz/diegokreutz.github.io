#!/usr/bin/env bash
# Mede cada URL de candidatos.tsv com curl e grava medicoes.csv.
# Uso: ./mede.sh [candidatos.tsv] [medicoes.csv]
set -uo pipefail

ENTRADA="${1:-candidatos.tsv}"
SAIDA="${2:-medicoes.csv}"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

conta() { grep -oiE "$1" "$2" | wc -l | tr -d ' '; }
tem() { if grep -qiE "$1" "$2"; then echo sim; else echo nao; fi; }

gerador() {
  local f="$1" g
  g="$(grep -oiE '<meta[^>]*name="generator"[^>]*>' "$f" | head -1 | grep -oiE 'content="[^"]*"' | sed 's/content=//; s/"//g')"
  if [[ -n "$g" ]]; then echo "$g"; return; fi
  if grep -qiE 'al-folio|/assets/js/distillpub' "$f"; then echo "Jekyll (al-folio)"; return; fi
  if grep -qiE 'wowchemy|hugo-blox|hugoblox' "$f"; then echo "Hugo (Wowchemy/Hugo Blox)"; return; fi
  if grep -qi 'academicpages\|minimal-mistakes' "$f"; then echo "Jekyll (academicpages/minimal-mistakes)"; return; fi
  if grep -qi 'squarespace' "$f"; then echo "Squarespace"; return; fi
  if grep -qi 'gstatic.com/sites\|www.gstatic.com/_/atari' "$f"; then echo "Google Sites"; return; fi
  if grep -qiE 'wp-content/themes|wp-includes' "$f"; then echo "WordPress"; return; fi
  if grep -qi '_next/static' "$f"; then echo "Next.js"; return; fi
  if grep -qi 'wix.com\|wixstatic' "$f"; then echo "Wix"; return; fi
  if grep -qiE 'drupal-settings-json|data-drupal|drupal\.js' "$f"; then echo "Drupal"; return; fi
  echo "sem indício (provável HTML manual)"
}

echo "id,nome,url,url_final,http,bytes_html,tempo_s,viewport,lang,og_image,n_script,n_css_externo,gerador,data_medicao" > "$SAIDA"
DATA="$(date -u +%Y-%m-%dT%H:%MZ)"

tail -n +2 "$ENTRADA" | while IFS=$'\t' read -r id nome _area _grupo _inst url; do
  f="$TMP/$id.html"
  info="$(curl -sS -L --max-time 30 --compressed -A "$UA" -o "$f" \
    -w '%{http_code}\t%{size_download}\t%{time_total}\t%{url_effective}' "$url" 2>/dev/null)" \
    || info="000	0	0	$url"
  IFS=$'\t' read -r http bytes tempo final <<< "$info"
  if [[ "$http" == "000" || "$http" =~ ^5 ]]; then
    sleep 3
    info="$(curl -sS -L --max-time 45 --compressed -A "$UA" -o "$f" \
      -w '%{http_code}\t%{size_download}\t%{time_total}\t%{url_effective}' "$url" 2>/dev/null)" \
      || info="000	0	0	$url"
    IFS=$'\t' read -r http bytes tempo final <<< "$info"
  fi
  [[ -f "$f" ]] || : > "$f"
  # Segue um redirecionamento por meta refresh em páginas-stub (< 2 KB).
  alvo="$(grep -oiE 'http-equiv="?refresh"?[^>]*url=[^">]+' "$f" | head -1 | sed -E 's/.*[uU][rR][lL]=//')"
  if [[ -n "$alvo" && "$bytes" -lt 2048 ]]; then
    info2="$(curl -sS -L --max-time 30 --compressed -A "$UA" -o "$f" \
      -w '%{http_code}\t%{size_download}\t%{time_total}\t%{url_effective}' "$alvo" 2>/dev/null)" \
      || info2="000	0	0	$alvo"
    IFS=$'\t' read -r http bytes tempo2 final <<< "$info2"
    tempo="$(awk -v a="$tempo" -v b="$tempo2" 'BEGIN{printf "%.6f", a+b}')"
    final="$final (via meta refresh)"
  fi
  vp="$(tem '<meta[^>]*name=.?viewport' "$f")"
  lang="$(grep -oiE '<html[^>]*lang="?[a-zA-Z-]+' "$f" | head -1 | grep -oiE '(^|[^:])lang="?[a-zA-Z-]+' | head -1 | sed 's/.*lang=//; s/"//g')"
  [[ -n "$lang" ]] || lang="ausente"
  og="$(tem 'property=.?og:image' "$f")"
  ns="$(conta '<script' "$f")"
  ncss="$(conta '<link[^>]*rel=.?stylesheet' "$f")"
  gen="$(gerador "$f" | tr ',' ';')"
  printf '%s,"%s",%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,"%s",%s\n' \
    "$id" "$nome" "$url" "$final" "$http" "$bytes" "$tempo" "$vp" "$lang" "$og" "$ns" "$ncss" "$gen" "$DATA" >> "$SAIDA"
  mkdir -p html && cp "$f" "html/$id.html"
done
echo "Gravado em $SAIDA"
