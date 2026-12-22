# Publishing SepidGPT

GitHub Releases is the distribution channel. Android APKs are Release builds signed with the
same private key on every build. Windows update installers are signed by Tauri's updater key;
the matching public key is embedded in the app. This is separate from Windows Authenticode:
the installer does not yet have a commercial publisher certificate and SmartScreen may show
an unknown publisher. Do not describe it as Microsoft-certified or store-approved.

## Fixed signing material

The private backup is outside Git at `%LOCALAPPDATA%\SepidGPT\release-signing` on the maintainer's
computer. Access is restricted to that Windows user and SYSTEM. It contains the Android PKCS12
keystore, encrypted updater private key and their recovery credentials. Keep an additional private,
offline backup. Never commit, attach to a release or share this directory. GitHub Secrets cannot be
read back as a normal backup. Losing or replacing keys can break the upgrade path for installed apps.

Required repository Actions secrets:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
- `TAURI_SIGNING_PRIVATE_KEY`
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`

Only the updater public key in `src-tauri/tauri.conf.json` and the public Android certificate
SHA-256 fingerprint in `docs/android-signing-sha256.txt` belong in Git. Routine version releases
must not generate new signing keys. The release job fails if signing secrets or signatures are missing.
Pull requests compile without signing secrets; fork PRs cannot publish an official update.

## Normal release

```sh
python scripts/set-version.py 2.3.0
npm run check
python -m unittest discover -s tests -p '*_test.py'
# Update CHANGELOG.md and docs/RELEASE_NOTES.md, then commit the reviewed changes.
git push origin main
# After CI is green:
git tag -a v2.3.0 -m "SepidGPT 2.3.0"
git push origin v2.3.0
```

Wait for web quality, Windows and Android jobs, then the release job. Verify the release contains
the `.exe`, its `.sig`, `SepidGPT-Android.apk`, `SepidGPT-Web.zip`, `latest.json`, and `SHA256SUMS.txt`.
The manifest is generated from the actual installer signature and versioned download URLs.
CI runs `apksigner verify` and checks the APK certificate against the fixed public fingerprint.
Android versionCode must always increase; the helper above does that automatically.

To build Android Release locally, set `ANDROID_KEYSTORE_PATH` to the private `.p12` file and supply
the other three Android signing variables through the process environment, then run
`npm run android:sync` and `android/gradlew.bat -p android assembleRelease`.
For signed Windows updater artifacts, supply `TAURI_SIGNING_PRIVATE_KEY` (file path or contents)
and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` in the process environment before `npm run build:tauri`.
Do not paste secret values into shell history, screenshots, issue reports or committed `.env` files.

## Update behavior and platform limits

- The app checks after startup, every six hours, and when the network returns. Settings also offers
  a manual check. Network failures do not block chatting; manual checks show a retry message.
- Windows uses the official Tauri updater to verify the pinned signature, install, and relaunch.
  Old versions before 2.2.0 require one manual installation to obtain this updater.
- Android downloads only from this repository's release path, checks package identity, increasing
  versionCode and matching signing certificate, and opens the Android package installer. The OS
  verifies the APK signature and the user approves installation. No silent-install privilege is used.
- The Android `REQUEST_INSTALL_PACKAGES` permission is for this directly distributed GitHub build.
  A future Google Play flavor must remove self-updating behavior and use Play's update mechanism.
- Previous debug APKs have a different signing key. Users must back up chats and keep their API key,
  uninstall the debug build once, install the first signed release, then restore chats. Later signed
  releases update in place with the same key. Uninstalling erases local app data.
- Update checks and downloads depend on GitHub reachability. They cannot guarantee operation under
  restricted national networking. A correctly signed APK can also be installed manually.

Compilation, mocked tests and signature checks do not prove a real-device update end to end.
Before broad distribution, test an older signed release upgrading to a newer signed release on a
physical Android phone, and test Windows signature rejection, installation and relaunch on Windows.
