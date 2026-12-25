#!/usr/bin/env bash
# Fabrique CoachLive.apk avec les seuls outils du SDK Android (aucun téléchargement).
set -euo pipefail
N=${BUILD_NO:-1}; BT=$(ls -d "$ANDROID_HOME"/build-tools/3[4-9]* | sort -V | tail -1); PF=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-9]* | sort -V | head -1)/android.jar
S=app/src/main; rm -rf out; mkdir -p out/classes out/dex
"$BT/aapt2" compile --dir $S/res -o out/res.zip
"$BT/aapt2" link -o out/base.apk -I "$PF" --manifest $S/AndroidManifest.xml -A $S/assets --min-sdk-version 26 --target-sdk-version 34 --version-code "$N" --version-name "1.$N" out/res.zip
javac -encoding UTF-8 --release 11 -cp "$PF" -d out/classes $(find $S/java -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$PF" --output out/dex $(find out/classes -name '*.class')
(cd out/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 out/base.apk out/aligned.apk
keytool -genkeypair -keystore out/k.p12 -storetype PKCS12 -storepass coachlive -alias coach -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Coach Live" 2>/dev/null
"$BT/apksigner" sign --ks out/k.p12 --ks-pass pass:coachlive --out CoachLive.apk out/aligned.apk
"$BT/apksigner" verify --verbose CoachLive.apk
"$BT/aapt2" dump badging CoachLive.apk | head -8; unzip -l CoachLive.apk
