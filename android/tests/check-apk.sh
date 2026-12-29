#!/usr/bin/env bash
# Vérification en lecture seule du candidat signé, sans accès à la clé.
set -euo pipefail
cd "$(dirname "$0")/../.."
source android/update-check.sh
apk=${1:-Berte-1.1.apk}
[[ -s "$apk" ]] || fail_update "APK 1.1 absent."
echo "7ec5396563d6fe21141534aa6019680db14fa9a25a4309193ee651318bf427eb  $BASE" |
  sha256sum --check --status || fail_update "APK de référence modifié."
check_update "$apk"
info=$("$TOOLS/aapt2" dump badging "$apk")
for marker in "minSdkVersion:'26'" "targetSdkVersion:'35'" \
  "launchable-activity: name='fr.plouflesbains.berte.GameActivity'" \
  "uses-feature-not-required: name='android.hardware.gamepad'" "uses-gl-es: '0x30000'"; do
  grep -Fq "$marker" <<<"$info" || fail_update "Déclaration Android manquante ($marker)."
done
unzip -tq "$apk"
page=$(mktemp --suffix=.html)
trap 'rm -f -- "$page"' EXIT
unzip -p "$apk" assets/index.html > "$page"
if [[ $# -gt 1 ]]; then cmp "$2" "$page"; fi
node android/assets.test.cjs "$page"
node android/test.cjs "$page"
node android/test.cjs --upgrade "$page"
sha256sum "$apk"
