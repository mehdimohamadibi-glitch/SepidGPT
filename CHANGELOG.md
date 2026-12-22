# Changelog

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
