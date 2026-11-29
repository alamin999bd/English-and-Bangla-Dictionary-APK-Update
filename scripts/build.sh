#!/usr/bin/env bash
set -euo pipefail

# Reproducible Android APK build for the existing English & Bangla Dictionary app.
# Required: Android SDK platform + build-tools, JDK 17, and the ORIGINAL signing keystore.
S="${1:?Usage: bash scripts/build.sh /path/to/EBD_project}"
S="$(cd "$S" && pwd)"
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"
: "${SDK:?Set ANDROID_SDK_ROOT (or ANDROID_HOME) to the Android SDK directory}"

BUILD_TOOLS_VERSION="${BUILD_TOOLS_VERSION:-35.0.0}"
ANDROID_API="${ANDROID_API:-35}"
MIN_API="${MIN_API:-24}"
BT="$SDK/build-tools/$BUILD_TOOLS_VERSION"
ANDROID_JAR="$SDK/platforms/android-$ANDROID_API/android.jar"
AAPT="$BT/aapt"
D8="$BT/d8"
ZIPALIGN="$BT/zipalign"
APKSIGNER="$BT/apksigner"

KEYSTORE="${KEYSTORE:-$S/ebd.keystore}"
KEY_ALIAS="${KEY_ALIAS:-}"
: "${KEYSTORE_PASS:?Set KEYSTORE_PASS securely in the build environment}"
: "${KEY_ALIAS:?Set KEY_ALIAS to the alias in the original signing keystore}"
KEY_PASS="${KEY_PASS:-$KEYSTORE_PASS}"

for f in "$ANDROID_JAR" "$AAPT" "$D8" "$ZIPALIGN" "$APKSIGNER"; do
  [[ -f "$f" ]] || { echo "Required Android build tool not found: $f" >&2; exit 1; }
done
[[ -f "$KEYSTORE" ]] || { echo "Original signing keystore not found: $KEYSTORE" >&2; exit 1; }

B="$S/build"
rm -rf "$B"
mkdir -p "$B/classes" "$B/dex" "$B/res" "$B/assets/www"

cp -R "$S/android/res/." "$B/res/"
for density in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  mkdir -p "$B/res/mipmap-$density"
  for icon in ic_launcher.png ic_launcher_fg.png; do
    src="$S/assets/res/mipmap-$density/$icon"
    [[ -f "$src" ]] || { echo "Missing app icon: $src" >&2; exit 1; }
    cp "$src" "$B/res/mipmap-$density/"
  done
done
cp -R "$S/www/." "$B/assets/www/"

# Compile against the selected installed Android platform.
javac --release 8 -encoding UTF-8 -cp "$ANDROID_JAR" \
  -d "$B/classes" "$S/android/src/com/ebd/dictionary/MainActivity.java"
jar --create --file "$B/classes.jar" -C "$B/classes" .

# Convert compiled Java classes to DEX using the installed Android build-tools.
"$D8" --lib "$ANDROID_JAR" --min-api "$MIN_API" \
  --output "$B/dex" "$B/classes.jar"
[[ -f "$B/dex/classes.dex" ]] || { echo "D8 did not produce classes.dex" >&2; exit 1; }
cp "$B/dex/classes.dex" "$B/classes.dex"

"$AAPT" package -f \
  -M "$S/android/AndroidManifest.xml" \
  -S "$B/res" -A "$B/assets" \
  -I "$ANDROID_JAR" -F "$B/app.unsigned.apk"
# classes.dex must be at the APK root, not in a nested folder.
(cd "$B" && "$AAPT" add app.unsigned.apk classes.dex >/dev/null)
"$ZIPALIGN" -f -p 4 "$B/app.unsigned.apk" "$B/app.aligned.apk"

# Secrets are passed only through environment variables; never echo them.
"$APKSIGNER" sign \
  --ks "$KEYSTORE" \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass env:KEYSTORE_PASS \
  --key-pass env:KEY_PASS \
  --out "$S/EnglishBanglaDictionary.apk" \
  "$B/app.aligned.apk"
"$APKSIGNER" verify --verbose "$S/EnglishBanglaDictionary.apk"
ls -lh "$S/EnglishBanglaDictionary.apk"
