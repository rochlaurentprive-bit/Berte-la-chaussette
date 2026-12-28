#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
SDK=${ANDROID_HOME:?}
TOOLS=${TOOLS:-$SDK/build-tools/35.0.0}
PLATFORM=${PLATFORM:-$SDK/platforms/android-35/android.jar}
OUT=$(mktemp -d)
mkdir -p "$OUT/assets" "$OUT/classes" android/private
node build.cjs
node android/package.cjs "$OUT/assets/index.html"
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
KEY=android/private/berte.p12
PASS=android/private/password
umask 077
if [ ! -f "$KEY" ]; then
openssl rand -hex 32 > "$PASS"
keytool -genkeypair -alias berte -keyalg RSA -keysize 3072 -validity 12000 -storetype PKCS12 -keystore "$KEY" -storepass:file "$PASS" -dname "CN=Berte, O=Plouf-les-Bains"
fi
"$TOOLS/apksigner" sign --ks "$KEY" --ks-pass file:"$PASS" --ks-key-alias berte --out Berte-1.0.apk "$OUT/aligned.apk"
"$TOOLS/apksigner" verify --verbose --print-certs Berte-1.0.apk
"$TOOLS/zipalign" -c 4 Berte-1.0.apk
"$TOOLS/aapt2" dump badging Berte-1.0.apk | head -15
