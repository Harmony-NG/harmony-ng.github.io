# Harmony-NG website

The website of [Harmony-NG](https://github.com/Harmony-NG/harmony-ng), the open firmware for Logitech Harmony Hubs and remotes. Its canonical address is `https://harmony-ng.dev`.

The site is tracked in [discussion #1269](https://github.com/Harmony-NG/harmony-ng/discussions/1269). Changes go through pull requests.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Landing page, official installer/firmware/app downloads, ecosystem overview, and docs links |
| `privacy/index.html` | Privacy Policy covering the Hub, client apps, desktop installer, and website (`https://harmony-ng.dev/privacy/`) |
| `support/index.html` | Support, install guides, FAQ, and issue trackers (`https://harmony-ng.dev/support/`) |
| `site.css`, `site.js` | Light and dark design (follows the system setting), accessible tabs, and semver-aware GitHub Releases resolver (`Harmony-NG/harmony-ng`) |
| `assets/` | Official Harmony-NG logo, tab/home-screen icons, `og-image.png`, and screenshots copied from `Harmony-NG/harmony-ng` |
| `.nojekyll` | Disables Jekyll filtering on GitHub Pages |

## Deployment rules

- Merging to `main` publishes live immediately.
- The `CNAME` file on `main` must stay untouched.
- Do not create any folder named `harmony-ng`, because the core repository's GitHub Pages site is served at `https://harmony-ng.dev/harmony-ng/`.

## Identifiers & follow-up

- New apps use the `dev.harmonyng.*` reverse-DNS prefix (no hyphen, for Android package name compatibility). The existing Android app keeps its current package ID and signing key.
- `.well-known/apple-app-site-association` and `.well-known/assetlinks.json` will be added in a follow-up PR once the Apple Developer Team ID, final bundle IDs, and Android release certificate SHA-256 fingerprint are confirmed.
- Custom domain (`harmony-ng.dev`) is configured in GitHub Pages settings; `harmony-ng.app` and `harmony-ng.net` already redirect to it.

For the firmware, apps, and plugins, see the [Harmony-NG organization](https://github.com/Harmony-NG).
