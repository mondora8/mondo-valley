#!/bin/sh
# Builds android/build/mondo-valley.apk. Needs: aapt apksigner zipalign dalvik-exchange libandroid-23-java and a JDK (Ubuntu packages).
# KEYSTORE and KEYPASS name the signing key. MV_SERVER=https://your-server puts online play in the app.
set -e
cd "$(dirname "$0")"; : "${KEYSTORE:?set KEYSTORE to your signing key file}" "${KEYPASS:?set KEYPASS}"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
rm -rf build; mkdir -p build/classes build/assets; cp -r ../public build/assets/public
[ -z "$MV_SERVER" ] || echo "window.MV_SERVER='$MV_SERVER';" > build/assets/public/config.js
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d build/classes $(find src -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output=build/classes.dex build/classes
aapt package -f -0 arsc -0 bin -M AndroidManifest.xml -S res -A build/assets -I "$JAR" -F build/u.apk
(cd build && aapt add u.apk classes.dex >/dev/null)
zipalign -f -p 4 build/u.apk build/a.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out build/mondo-valley.apk build/a.apk
apksigner verify --verbose build/mondo-valley.apk | grep -E "^Verif|v[23]" ; ls -l build/mondo-valley.apk
