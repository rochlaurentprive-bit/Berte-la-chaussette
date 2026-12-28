#!/usr/bin/env bash
# Test de l'adaptateur Android sans fabrication ni signature d'APK.
set -eu
cd "$(dirname "$0")/../.."
out=$(mktemp -d "${TMPDIR:-/tmp}/berte-pad-XXXXXX")
api=${PLATFORM:-${ANDROID_HOME:?}/platforms/android-35/android.jar}
tools=${TOOLS:-${ANDROID_HOME:?}/build-tools/35.0.0}
sources=(android/GameActivity.java android/tests/PadMappingTest.java)
if [ -n "${ECJ:-}" ]; then
  java -jar "$ECJ" -1.8 -proc:none -bootclasspath "$api" -d "$out" "${sources[@]}"
else
  javac -source 8 -target 8 -bootclasspath "$api" -d "$out" "${sources[@]}"
fi
java -cp "$out" fr.plouflesbains.berte.PadMappingTest
java -cp "$out" fr.plouflesbains.berte.PadMappingTest batch | node android/tests/batched-input.cjs
java -cp "$tools/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$api" \
  --output "$out" "$out"/fr/plouflesbains/berte/{GameActivity*,PadMapping}.class
test -s "$out/classes.dex"
echo "DEX vérifié dans $out"
