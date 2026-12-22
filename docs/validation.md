# Validation record

Measured locally on Windows with Node.js 24.21.0. Baseline source: `d8916bd`.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | 34 tests passed across 8 files |
| `npm run build` | Passed |
| `git diff --check` | Passed |
| `npm audit --omit=dev` | 0 reported vulnerabilities |
| Full dependency audit | 5 high findings in the Capacitor development tooling's `plist` dependency chain remain |

The KaTeX dependency is shared at 0.19.1 through an explicit override; the renderer's regression
tests and browser checks passed with this version. An incompatible CLI downgrade was not applied
to silence the remaining development-tool audit findings.

## Distribution size

Sum of actual files in `dist/`, uncompressed, after `npm run build`:

| Build | Bytes | Decimal MB |
| --- | ---: | ---: |
| Original | 8,282,354 | 8.28 |
| Updated | 4,852,468 | 4.85 |

Reduction: approximately **41.4%**. These numbers describe the web distribution, including the local
diagram engine, fonts and logo. They are not installer sizes, APK sizes, RAM measurements or
network transfer sizes. Later source changes will alter the exact numbers.

The welcome page's generated HTML preloads React and icons. Scientific Markdown and KaTeX are
deferred until a conversation is rendered. The local Mermaid Tiny asset is loaded when a Mermaid
diagram needs rendering. WOFF/TTF fallback fonts are excluded; WOFF2 is retained.

## Browser checks

Checked the local Vite development app and the actual `dist/` build served by `npm run preview`:

- Persian RTL and English LTR; light and dark themes.
- Mobile viewport widths 320, 360 and 390 px, and the desktop browser viewport.
- No page-level horizontal overflow at the tested mobile widths. At 320 px, both the header and
  composer measured 320 px. Code blocks retain their own horizontal scroll containers.
- The built-in half-adder example rendered one display equation, one truth table, a loaded SVG
  schematic and a loaded Mermaid diagram, with zero KaTeX errors.
- Zoom button changed the image to 125%; closing restored focus. Two-finger zoom, pan, reset and
  Escape are additionally covered by the DOM-based regression test.
- Backup dialog opened, the download event occurred, and closing returned focus to its trigger.
- The production example emitted no console warnings or errors during inspection. Rendering
  scripts were served from the local application origin.

## Limits of this verification

- API interoperability tests use mocked responses. No authenticated request to a live provider was
  made; billing, current model availability, CORS and restricted-network availability remain unverified.
- A native Windows installer and Android APK were not built locally. Rust/Android tooling was not
  available on PATH. The existing native CI jobs remain, with a new separate web quality job.
- Viewport and simulated gesture checks do not replace testing a physical phone, native keyboard,
  WebView, microphone or fullscreen behavior on each target platform.
- No Lighthouse score or real-device performance/RAM benchmark is claimed.

## 2.1.0 architecture update

Provider networking, conversation serialization and stream events are separate modules.
Native key vaults and attachment references were added; the new tests cover key stripping,
attachment reuse, hydration, missing asset errors and IndexedDB orphan cleanup.
Composer focus was inspected in the production build: textarea outline `none`, input radius
14 px, container radius 24 px, and a soft focus ring on the outer container.
Native build results are verified separately through GitHub Actions after upload.

## 2.2.0 signed publishing

The local TypeScript check and production build passed, along with 40 JavaScript regression tests
and a Python test of release metadata, signature-file presence and checksum generation.
New tests cover stable version ordering, missing releases, desktop installer failure without a
relaunch, Android asset selection, and keeping provider API credentials out of update requests.
The manual update check was exercised in the production web preview and displayed the expected
up-to-date response from GitHub. Native builds additionally verify the APK signer in CI.
No physical Android update or Windows install/relaunch end-to-end test is claimed by these checks.
