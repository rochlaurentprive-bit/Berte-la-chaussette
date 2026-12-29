#!/usr/bin/env bash
# Vérifications communes au contrôle préliminaire et à la signature.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
TOOLS=${TOOLS:-${ANDROID_HOME:?}/build-tools/35.0.0}
BASE=downloads/Berte-1.0.apk
KEY=${BERTE_SIGNING_DIR:-android/private}/berte.p12
PASS=${BERTE_SIGNING_DIR:-android/private}/password

fail_update() { echo "$1" >&2; exit 1; }
apk_certificate() {
  "$TOOLS/apksigner" verify --print-certs "$1" |
    awk '/^Signer #[0-9]+ certificate SHA-256 digest:/ {count++; hash=$NF}
         END {if(count!=1) exit 1; print hash}'
}
check_signing() {
  [[ -s "$KEY" && -s "$PASS" ]] || fail_update "Signature d’origine indisponible."
  echo "7ec5396563d6fe21141534aa6019680db14fa9a25a4309193ee651318bf427eb  $BASE" |
    sha256sum --check --status || fail_update "APK 1.0 modifié."
  local expected actual
  expected=$(apk_certificate "$BASE") || fail_update "Signature 1.0 invalide."
  actual=$(keytool -exportcert -alias berte -keystore "$KEY" -storetype PKCS12 \
    -storepass:file "$PASS" 2>/dev/null | sha256sum | cut -d' ' -f1) ||
    fail_update "Impossible de lire le certificat."
  [[ "$expected" == "$actual" ]] || fail_update "Le certificat diffère de la version 1.0."
  echo "Certificat conforme à la signature de la 1.0."
}
check_identity() {
  local metadata=$1
  [[ "$metadata" =~ ^package:\ name=\'fr\.plouflesbains\.berte\'\ versionCode=\'([0-9]+)\'\ versionName=\'1\.1\' ]] ||
    fail_update "Paquet ou version inattendu."
  (( BASH_REMATCH[1] > 1 )) || fail_update "Le versionCode doit dépasser 1."
}
check_offline() {
  local permissions
  permissions=$("$TOOLS/aapt2" dump permissions "$1") || fail_update "Manifeste illisible."
  [[ "$permissions" != *android.permission.INTERNET* ]] || fail_update "Accès réseau inattendu."
  # Ne livrer que la page autonome, le code Android et les ressources compilées.
  unzip -Z1 "$1" | awk '
    $0=="assets/index.html" {html++; next}
    $0=="classes.dex" {dex++; next}
    $0=="AndroidManifest.xml" {manifest++; next}
    $0=="resources.arsc" {resources++; next}
    /^res\// || /^META-INF\/(MANIFEST[.]MF|[A-Za-z0-9_-]+[.](SF|RSA|DSA|EC))$/ {next}
    {extra++}
    END {if(html!=1 || dex!=1 || manifest!=1 || resources!=1 || extra) exit 1}
  ' || fail_update "Contenu Android incomplet ou fichier inattendu."
}
check_update() {
  local metadata
  metadata=$("$TOOLS/aapt2" dump badging "$1" | sed -n '1p')
  check_identity "$metadata"
  check_offline "$1"
  "$TOOLS/zipalign" -c 4 "$1"
  local signed reference
  signed=$(apk_certificate "$1") || fail_update "Signature du nouvel APK invalide."
  reference=$(apk_certificate "$BASE") || fail_update "Signature 1.0 invalide."
  [[ "$signed" == "$reference" ]] || fail_update "Certificat final non conforme."
}
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  check_signing
  if [[ $# -gt 0 ]]; then check_update "$1"; fi
fi
