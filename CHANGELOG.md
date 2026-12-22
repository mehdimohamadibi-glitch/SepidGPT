# Changelog

## 2.2.1

- Publish the signed Android APK from the artifact subdirectory alongside Windows updates and checksums.
- Keep the same Android and Windows update signing identities introduced in 2.2.0.

## 2.2.0

- Publish Android Release APKs signed with a fixed private key; verify the signer fingerprint in CI.
- Add automatic update discovery on startup, reconnection and every six hours, plus a manual check.
- Windows downloads and installs through the official Tauri updater with a pinned signing key.
- Android verifies APK package identity, newer versionCode and signer before opening the system installer.
- Publish updater metadata, installer signatures and SHA-256 checksums with each release.
- Add beginner installation instructions and a separate maintainer release/signing guide.

Android users upgrading from an old debug APK must back up their chats and keep their API key,
uninstall the debug build once, then install this signed release and restore the backup.
Future signed releases update in place. Windows installations older than 2.2.0 need one manual
installation to obtain the updater. Windows update signatures do not replace an Authenticode
publisher certificate. Android installation still requires system/user confirmation.

## 2.1.2

- Recover gracefully when an old browser tab blocks a database upgrade.
- Close database connections on version changes; avoid queuing blocked upgrade requests.

## 2.1.1

- Remove orphan native attachment files only after history is safely saved.
- Avoid resending unchanged media across the desktop IPC bridge.
- Preserve the credential vault when native settings fail to load.

## 2.1.0

- Softer rounded composer, container focus ring, quieter borders and responsive input sizing.
- Separate OpenAI-compatible provider adapter, conversation payload builder and chat event hook.
- Windows Credential Manager and Android Keystore backed storage for active and profile API keys.
  Legacy keys migrate only after a successful secure write; vault failures are reported.
- Separate attachment records with stable references, atomic IndexedDB history/asset updates,
  legacy history migration and orphan cleanup on web/Android.
- Scientific Markdown fixes, isolated SVG diagrams, gesture image viewer and portable backups.
- Local Mermaid Tiny and WOFF2 assets with deferred scientific rendering.
- Automated regression tests and a web quality job alongside native Windows and Android builds.

Native installers are not publisher-signed. The Android workflow produces a debug APK.
Signed automatic updates require publisher signing credentials and are not enabled in this release.
Live API access and behavior on physical phones still depend on the user's provider and device.
