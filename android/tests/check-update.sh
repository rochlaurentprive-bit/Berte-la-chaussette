#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
# Contrôles en lecture seule. Aucun APK construit ou signé.
source android/update-check.sh
check_signing
check_offline "$BASE"
if (unzip(){ printf '%s\n' AndroidManifest.xml resources.arsc assets/index.html classes.dex notes.txt; }; check_offline "$BASE") 2>/dev/null; then exit 1; fi
if (unzip(){ printf '%s\n' AndroidManifest.xml resources.arsc assets/index.html; }; check_offline "$BASE") 2>/dev/null; then exit 1; fi
if (KEY=/dev/null; check_signing) 2>/dev/null; then exit 1; fi
if (PASS=/dev/null; check_signing) 2>/dev/null; then exit 1; fi
if (BASE=/dev/null; check_signing) 2>/dev/null; then exit 1; fi
identity="package: name='fr.plouflesbains.berte' versionCode='2' versionName='1.1'"
check_identity "$identity"
if (check_identity "${identity/2/1}") 2>/dev/null; then exit 1; fi
if (check_identity "${identity/berte/autre}") 2>/dev/null; then exit 1; fi
if (check_update "$BASE") 2>/dev/null; then exit 1; fi
# Les doubles de test ne servent qu’à contrôler les branches de refus.
if (apk_certificate(){ echo autre; }; check_signing) 2>/dev/null; then exit 1; fi
echo "Absence de clé, mot de passe absent, APK altéré, ancienne version et certificat différent refusés."
