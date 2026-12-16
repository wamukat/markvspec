#!/usr/bin/env bash
set -euo pipefail
dir=$1
shift
[[ $# -gt 0 ]]
for source in "$@"; do
  file="$dir/$(basename "$source" .vspec.md).pdf"
  [[ -s "$file" ]] || { echo "Missing PDF: $file" >&2; exit 1; }
  if [[ "${MARKVSPEC_REQUIRE_PDF:-0}" == 1 ]] || command -v pdfinfo >/dev/null; then
    info=$(LC_ALL=C pdfinfo "$file" 2>&1) || { echo "$file: $info" >&2; exit 1; }
    [[ "$info" =~ Pages:[[:space:]]+[1-9] && "$info" != *"Syntax Error"* ]] || { echo "Invalid PDF: $file" >&2; exit 1; }
    if [[ "${MARKVSPEC_REQUIRE_PDF:-0}" == 1 ]]; then
      node scripts/check-last-page.mjs "$file" "$(awk '/^Pages:/{print $2}' <<< "$info")"
    fi
  fi
done
printf 'Verified %s PDFs\n' "$#"
