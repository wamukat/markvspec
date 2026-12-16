#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEFAULT_OUT_DIR="$ROOT_DIR/.markvspec-regression"
OUT_DIR="${1:-$DEFAULT_OUT_DIR}"
HTML_DIR="$OUT_DIR/html"
PDF_DIR="$OUT_DIR/pdf"
LOG_FILE="$OUT_DIR/print-regression.log"
PDF_SCOPE="${MARKVSPEC_PRINT_REGRESSION_SCOPE:-smoke}"

SMOKE_PDF_EXAMPLES=(
  "examples/01-basics/hello-screen.vspec.md"
  "examples/02-states/responsive-profile.vspec.md"
  "examples/03-actions/form-submit-flow.vspec.md"
  "examples/04-real-world-screens/profile-edit-rich.vspec.md"
  "examples/05-reuse/profile-page-with-template.vspec.md"
  "examples/07-project-documents/screens/account-dashboard.vspec.md"
)

case "$PDF_SCOPE" in
  smoke|full)
    ;;
  *)
    printf 'Unsupported MARKVSPEC_PRINT_REGRESSION_SCOPE=%s. Use smoke or full.\n' "$PDF_SCOPE" >&2
    exit 1
    ;;
esac

mkdir -p "$OUT_DIR"
# Clear the success manifest before any build step. Use fresh, dedicated output directories.
: > "$OUT_DIR/pdf-files.txt"
: > "$LOG_FILE"
rm -rf "$HTML_DIR" "$PDF_DIR"
mkdir -p "$HTML_DIR" "$PDF_DIR"
trap 'exit 130' INT TERM

run() {
  printf '$ %s\n' "$*" | tee -a "$LOG_FILE"
  "$@" 2>&1 | tee -a "$LOG_FILE"
}

cd "$ROOT_DIR"

run npm run build -w @markvspec/core
run npm run build -w @markvspec/exporter
run npm run bundle -w @markvspec/cli
run node packages/cli/dist/index.js validate "examples/**/*.vspec.md" --fail-on-warnings
run node packages/cli/dist/index.js export html "examples/**/*.vspec.md" --out "$HTML_DIR"
printf 'PDF regression scope: %s\n' "$PDF_SCOPE" | tee -a "$LOG_FILE"

check_html_artifacts() {
  local missing=0
  local file
  while IFS= read -r file; do
    if ! LC_ALL=C grep -q 'State Views' "$file" && ! LC_ALL=C grep -q '状態ビュー' "$file"; then
      printf 'Missing State Views section in %s\n' "$file" | tee -a "$LOG_FILE"
      missing=1
    fi
    if ! LC_ALL=C grep -q 'class="doc-section state-screen-section"' "$file"; then
      printf 'Missing rendered state screen sections in %s\n' "$file" | tee -a "$LOG_FILE"
      missing=1
    fi
    if ! LC_ALL=C grep -q 'class="wireframe-section"' "$file"; then
      printf 'Missing rendered wireframe sections in %s\n' "$file" | tee -a "$LOG_FILE"
      missing=1
    fi
    if ! LC_ALL=C grep -q '@media print' "$file"; then
      printf 'Missing print stylesheet in %s\n' "$file" | tee -a "$LOG_FILE"
      missing=1
    fi
  done < <(find "$HTML_DIR" -type f -name '*.html' -size +0c | sort)
  return "$missing"
}

check_html_artifacts

if [[ "$PDF_SCOPE" == "full" ]]; then
  PDF_INPUTS=()
  while IFS= read -r file; do PDF_INPUTS+=("$file"); done < <(find examples -name '*.vspec.md' -type f | sort)
else
  PDF_INPUTS=("${SMOKE_PDF_EXAMPLES[@]}")
fi

printf '$ node packages/cli/dist/index.js export pdf' | tee -a "$LOG_FILE"
printf ' %s' "${PDF_INPUTS[@]}" | tee -a "$LOG_FILE"
printf ' --out %s\n' "$PDF_DIR" | tee -a "$LOG_FILE"
if node packages/cli/dist/index.js export pdf "${PDF_INPUTS[@]}" --out "$PDF_DIR" 2>&1 | tee -a "$LOG_FILE" &&
    bash scripts/verify-print-batch.sh "$PDF_DIR" "${PDF_INPUTS[@]}" 2>&1 | tee -a "$LOG_FILE"; then
  find "$PDF_DIR" -type f -name '*.pdf' -size +0c | sort > "$OUT_DIR/pdf-files.txt"
else
  : > "$OUT_DIR/pdf-files.txt"
  if [[ "${MARKVSPEC_REQUIRE_PDF:-0}" == "1" ]]; then
    printf 'PDF export failed and MARKVSPEC_REQUIRE_PDF=1 is set.\n' | tee -a "$LOG_FILE"
    exit 1
  fi
  printf 'PDF export failed or no compatible browser was found; HTML artifacts remain available for browser print checks.\n' | tee -a "$LOG_FILE"
fi

find "$HTML_DIR" -type f -name '*.html' -size +0c | sort > "$OUT_DIR/html-files.txt"
printf '%s\n' "$PDF_SCOPE" > "$OUT_DIR/pdf-scope.txt"
printf 'Print regression artifacts written to %s\n' "$OUT_DIR" | tee -a "$LOG_FILE"
