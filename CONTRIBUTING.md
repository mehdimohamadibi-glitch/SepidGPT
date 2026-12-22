# Contributing to SepidGPT

Use Node.js 24 or newer, then run:

```sh
npm ci
npm run dev
npm run check
```

Keep runtime code in TypeScript with strict types. Add regression tests when changing API parsing,
history storage, import validation or scientific rendering. Small appearance changes only need
visual verification. Match existing formatting with the repository's Prettier configuration.

Before submitting a pull request, verify Persian RTL and English LTR, light and dark themes,
and narrow mobile viewports. Use the built-in sample conversation to check equations, tables,
SVG and Mermaid without an account. Test connection changes against a compatible provider
when credentials are available, and clearly label mocked versus live checks.

Never include API keys, private conversations, user backups or device-specific build settings
in commits, logs, issue reports or screenshots. Do not add runtime fonts/scripts from public CDNs:
installed desktop and Android builds must carry their rendering assets locally.

The `quality` GitHub Actions job runs the same checks as `npm run check`. Native Windows and
Android jobs build separately; changes in Rust or Gradle also need their respective toolchains.
