import { copyFile, mkdir, access, readFile, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, resolve } from 'node:path';

const root = process.cwd();
const files = [
  ['android-plugin/CampusAcademicPlugin.java', 'android/app/src/main/java/com/campus/lifeapp/CampusAcademicPlugin.java'],
  ['android-plugin/MainActivity.java', 'android/app/src/main/java/com/campus/lifeapp/MainActivity.java'],
  ['android-plugin/res/raw/jxvcie_xcc_trust_ov_ssl_ca.pem', 'android/app/src/main/res/raw/jxvcie_xcc_trust_ov_ssl_ca.pem'],
  ['android-plugin/res/xml/network_security_config.xml', 'android/app/src/main/res/xml/network_security_config.xml'],
];

for (const [source, target] of files) {
  const from = resolve(root, source);
  const to = resolve(root, target);
  await access(from, constants.R_OK);
  await mkdir(dirname(to), { recursive: true });
  await copyFile(from, to);
}

const manifestPath = resolve(root, 'android/app/src/main/AndroidManifest.xml');
let manifest = await readFile(manifestPath, 'utf8');
if (!manifest.includes('android:networkSecurityConfig=')) {
  manifest = manifest.replace(
    /<application\b/,
    '<application\n        android:networkSecurityConfig="@xml/network_security_config"'
  );
  await writeFile(manifestPath, manifest, 'utf8');
}

// Compile Java 17 source consistently on local JDK 17 and CI JDK 21.
for (const path of [
  'android/app/capacitor.build.gradle',
  'android/capacitor-cordova-android-plugins/build.gradle',
]) {
  const gradlePath = resolve(root, path);
  let gradle = await readFile(gradlePath, 'utf8');
  gradle = gradle.replaceAll('JavaVersion.VERSION_21', 'JavaVersion.VERSION_17');
  await writeFile(gradlePath, gradle, 'utf8');
}

// Keep the Android installer version aligned with the app's single source of truth.
const packageJson = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const [major, minor, patch] = packageJson.version.split('.').map(Number);
const versionCode = major * 1_000_000 + minor * 1_000 + patch;
const appGradlePath = resolve(root, 'android/app/build.gradle');
let appGradle = await readFile(appGradlePath, 'utf8');
appGradle = appGradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
appGradle = appGradle.replace(/versionName\s+"[^"]+"/, `versionName "${packageJson.version}"`);

// Bind debug builds to the repository's stable key explicitly. Copying the key
// into ~/.android alone is not reliable across CI runner HOME configurations.
if (!appGradle.includes('storeFile rootProject.file("../android-signing/debug.keystore")')) {
  appGradle = appGradle.replace(
    /android\s*\{/,
    `android {
    signingConfigs {
        debug {
            storeFile rootProject.file("../android-signing/debug.keystore")
            storePassword "android"
            keyAlias "androiddebugkey"
            keyPassword "android"
        }
    }`
  );
}
if (!/buildTypes\s*\{[\s\S]*?debug\s*\{[\s\S]*?signingConfig\s+signingConfigs\.debug/.test(appGradle)) {
  appGradle = appGradle.replace(
    /buildTypes\s*\{/,
    `buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }`
  );
}
await writeFile(appGradlePath, appGradle, 'utf8');

console.log(`Android sources prepared for version ${packageJson.version} (versionCode ${versionCode}).`);
