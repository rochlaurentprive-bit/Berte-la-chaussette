#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
SDK=${ANDROID_HOME:?}
TOOLS=${TOOLS:-$SDK/build-tools/35.0.0}
PLATFORM=${PLATFORM:-$SDK/platforms/android-35/android.jar}
case "${1:-}" in
  --update)
    source android/update-check.sh
    check_signing
    node -e '
      const xml=require("fs").readFileSync("android/AndroidManifest.xml","utf8");
      if (!xml.includes("android:versionName=\"1.1\"") ||
          !(Number(xml.match(/android:versionCode="([0-9]+)"/)?.[1]) > 1))
        throw Error("La mise à jour exige la version 1.1 et un versionCode supérieur à 1");
    '
    TARGET=Berte-1.1.apk
    ;;
  "")
    TARGET=Berte-local.apk
    KEY=android/private/local.p12
    PASS=android/private/local-password
    ;;
  *) echo "Usage: bash android/build.sh [--update]" >&2; exit 1 ;;
esac
if [[ -e "$TARGET" || -L "$TARGET" ]]; then
  echo "$TARGET existe déjà. Aucun fichier remplacé." >&2
  exit 1
fi
OUT=$(mktemp -d "$PWD/.berte-build.XXXXXX")
trap 'rm -rf -- "$OUT"' EXIT
mkdir -p "$OUT/assets" "$OUT/classes"
node build.cjs
node android/package.cjs "$OUT/assets/index.html"
node android/assets.test.cjs "$OUT/assets/index.html"
"$TOOLS/aapt2" compile --dir android/res -o "$OUT/res.zip"
"$TOOLS/aapt2" link -I "$PLATFORM" --manifest android/AndroidManifest.xml -A "$OUT/assets" -0 html -o "$OUT/app.apk" "$OUT/res.zip"
if [ -n "${ECJ:-}" ]; then
java -jar "$ECJ" -nowarn -proc:none -1.8 -bootclasspath "$PLATFORM" -d "$OUT/classes" android/GameActivity.java
else
javac -source 8 -target 8 -bootclasspath "$PLATFORM" -d "$OUT/classes" android/GameActivity.java
fi
"$TOOLS/d8" --min-api 26 --lib "$PLATFORM" --output "$OUT" "$OUT"/classes/fr/plouflesbains/berte/*.class
(cd "$OUT" && zip -q app.apk classes.dex)
"$TOOLS/zipalign" -f 4 "$OUT/app.apk" "$OUT/aligned.apk"
if [[ "$TARGET" == Berte-local.apk && ! -e "$KEY" ]]; then
  mkdir -p android/private
  (set -C; openssl rand -hex 32 > "$PASS")
  keytool -genkeypair -alias berte -keyalg RSA -keysize 3072 -validity 12000 -storetype PKCS12 -keystore "$KEY" -storepass:file "$PASS" -dname "CN=Berte local"
fi
"$TOOLS/apksigner" sign --ks "$KEY" --ks-pass file:"$PASS" --ks-key-alias berte --out "$OUT/signed.apk" "$OUT/aligned.apk"
"$TOOLS/apksigner" verify "$OUT/signed.apk"
"$TOOLS/zipalign" -c 4 "$OUT/signed.apk"
if [[ "$TARGET" == Berte-1.1.apk ]]; then
  check_update "$OUT/signed.apk"
fi
unzip -p "$OUT/signed.apk" assets/index.html | cmp - "$OUT/assets/index.html"
unzip -p "$OUT/signed.apk" classes.dex | cmp - "$OUT/classes.dex"
ln -T "$OUT/signed.apk" "$TARGET"
echo "$TARGET vérifié."
