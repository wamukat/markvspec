#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
sandbox="$(mktemp -d)"
trap 'rm -rf "$sandbox"' EXIT
cd "$sandbox"
mkdir -p scripts bin artifacts/pdf
cp "$root"/scripts/{markvspec-print-regression,verify-print-batch}.sh scripts/
printf '#!/bin/sh\nexit 0\n' > bin/npm
cat > bin/node <<'FAKE'
#!/usr/bin/env bash
if [[ "$3" == pdf ]]; then
  case "$MODE" in
    complete)
      for name in hello-screen responsive-profile form-submit-flow profile-edit-rich profile-page-with-template account-dashboard; do
        echo complete > "artifacts/pdf/$name.pdf"
      done ;;
    interrupted) exit 130 ;;
    unavailable) exit 1 ;;
    corrupt) echo broken > artifacts/pdf/hello-screen.pdf ;;
    missing) ;; # exit zero without regenerating the previous six
  esac
fi
exit 0
FAKE
cat > bin/pdfinfo <<'FAKE'
#!/usr/bin/env bash
grep -q '^complete$' "$1" || exit 1
echo 'Pages: 3'
FAKE
chmod +x bin/{npm,node,pdfinfo}
export PATH="$sandbox/bin:$PATH"
for mode in missing interrupted unavailable corrupt; do
  for name in hello-screen responsive-profile form-submit-flow profile-edit-rich profile-page-with-template account-dashboard; do
    echo stale > "artifacts/pdf/$name.pdf"
  done
  echo stale > artifacts/pdf-files.txt
  if MODE=$mode MARKVSPEC_REQUIRE_PDF=1 bash scripts/markvspec-print-regression.sh artifacts; then
    echo "Accepted $mode" >&2
    exit 1
  fi
  [[ ! -s artifacts/pdf-files.txt ]]
done
MODE=unavailable MARKVSPEC_REQUIRE_PDF=0 bash scripts/markvspec-print-regression.sh artifacts
MODE=complete MARKVSPEC_REQUIRE_PDF=1 bash scripts/markvspec-print-regression.sh artifacts
[[ $(wc -l < artifacts/pdf-files.txt) -eq 6 ]]
