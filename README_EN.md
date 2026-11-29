<div align="center">
  <img src="assets/logo.svg" width="72" height="72" alt="Agy Toolkit Logo" />
  <h1>Agy Toolkit</h1>
  <p><strong>Local-first all-in-one enhancement plugin for Antigravity 2.0</strong></p>
  <p>Native appearance &amp; day/night paper themes, unified single-sidecar Wallpaper Prism engine, live metrics capsule &amp; usage dashboard, session branching, multi-account isolation, no-TUN proxy, SSH &amp; WSL2 support</p>
  <!-- plugin-badges:start -->
  <p>
    <a href="https://github.com/L0user07/agy-toolkit"><img src="https://img.shields.io/badge/Version-2.17.2-2563eb" height="20" alt="Version 2.17.2" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-16a34a" height="20" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Antigravity-2.33%2B-0f172a" height="20" alt="Antigravity 2.33+" />
    <img src="https://img.shields.io/badge/Node.js-%3E%3D22.13-339933" height="20" alt="Node.js >= 22.13" />
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20WSL2-475569" height="20" alt="Platform" />
  </p>
  <!-- plugin-badges:end -->
  <p><a href="README.md">简体中文</a> | <a href="docs/README_ZH_TW.md">繁體中文</a> | <strong>English</strong> | <a href="docs/README_FR.md">Français</a> | <a href="docs/README_JA.md">日本語</a> | <a href="docs/README_KO.md">한국어</a> | <a href="docs/README_DE.md">Deutsch</a> | <a href="docs/README_ES.md">Español</a> | <a href="docs/README_RU.md">Русский</a> | <a href="docs/README_VI.md">Tiếng Việt</a> | <a href="docs/README_PT_BR.md">Português (BR)</a> | <a href="docs/README_TR.md">Türkçe</a></p>
  <p>
    <a href="#features">Features</a> |
    <a href="#screenshots">Screenshots</a> |
    <a href="#installation">Installation</a> |
    <a href="#architecture">Architecture</a> |
    <a href="#privacy--offline-autonomy">Privacy &amp; Autonomy</a> |
    <a href="#development--testing">Development</a> |
    <a href="#acknowledgements--license">License</a>
  </p>
</div>

<p align="center">
  <img src="docs/images/hero-workspace.png" alt="Agy Toolkit workspace" width="100%" />
</p>

> **Design Principle**: Attaches to Antigravity 2.0 over the local CDP debugging interface and reads local SQLite and JSONL session files in read-only mode. It does not patch client installation binaries, requires no external background daemon, and disables upstream auto-update checks by default.

---

## Features

### 1. Native Appearance Panel, Day/Night Paper Themes & Layered Typography
- **Independent Day & Night Palettes**:
  - Light presets: `high-contrast`, `claude-clean`, and `parchment`.
  - Dark presets: `onyx` (official dark carbon) and `claude-warm` (warm charcoal dark), switchable live inside the appearance panel.
- **Four-Layer Typography**: Configure separate font families for UI chrome, Markdown body text, monospace code blocks, and the composer input.
- **UI Polish & Healers**: Three-state focus border styling, double-zoom mitigation, and built-in cold-boot / render deadlock healers (`lib/native-healers.js`).

### 2. Unified Single-Sidecar Wallpaper Prism Liquid Glass Engine
- **Zero External Daemon**: Integrates Wallpaper Prism (`lib/prism-service.mjs` + `prism/`) directly into the single `inspector` sidecar.
- **12-Region Optical Skinning & Visual Editor**: Local static/video wallpaper and Steam Workshop scene scanning, per-region glass optics presets, live DOM region picking, and an interactive visual editor (`lib/prism-visual-editor.mjs`).
- **Canary Fail-Safe**: Automatic fail-closed fallback if rendering anomalies occur, plus non-destructive migration from legacy `agy-wallpaper-prism` data.

### 3. Live Metrics Capsule, Context Telemetry & Usage Dashboard
- **Inline Session Metrics Capsule**: Live context window fill, cache reuse & compaction counts, throughput (`tok/s`), TTFT, model/tool durations, and subagent aggregation next to the composer.
- **Usage & Request Dashboard**: Unified desktop + `agy` CLI statistics with a 53-week heatmap, model token/cost breakdown, request search, and short-interval cache-drop alerts.
- **Overview Task Progress & Quotas**: Tracks native `update_steps` checklists, per-step timing, model group quotas, and taskbar unread counts.

### 4. Workflow Productivity & Multilingual UI
- **Full Session Branching & In-Place Editing**: Fork a full conversation (including subagent transcripts) from any historical response or edit and resend prior messages in place.
- **Compact Layout & Stage Updates**: Tighter message spacing with collapsible multi-step tool progress summaries.
- **12 UI Locales & Thinking Prompt Rule**: Localized menus, sidebars, settings, and Swarm panes, plus optional `nativeThinkingPrompt` rule synchronization.
- **Extras**: File context menu, optional WebGL composer working beam (off by default), and optional Beta AI thinking translation / input prediction (off by default).

### 5. Multi-Account Vault, No-TUN Proxy, SSH & WSL2
- **Multi-Account Isolation (off by default)**: Uses Windows Credential Manager, macOS Keychain, or Linux Secret Service with zero plaintext tokens on disk.
- **No-TUN App-Scoped Proxy (off by default)**: Injects HTTP/SOCKS5 proxy settings strictly into Antigravity with built-in connectivity checks and optional Force HTTP/1.1.
- **SSH Remote & WSL2**: Reads remote SSH session telemetry without installing anything on the remote host, and bridges Windows WSL2 CDP ports and restarts automatically.

---

## Screenshots

<table>
  <tr>
    <th width="50%">Context Window &amp; Speed Stats</th>
    <th width="50%">Overview Task Progress &amp; Quota</th>
  </tr>
  <tr>
    <td>
      <img src="docs/images/card-composer.png" alt="Context window and speed stats" width="100%" />
      <p>Inspect context fill, cache reuse, throughput, and optional quota halo right beside the composer.</p>
    </td>
    <td>
      <img src="docs/images/card-overview-panel.png" alt="Overview task progress and quota" width="100%" />
      <p>Track live execution steps, durations, and model group quotas in the right Overview panel.</p>
    </td>
  </tr>
  <tr>
    <th>Usage Overview (Light)</th>
    <th>Usage Overview (Dark)</th>
  </tr>
  <tr>
    <td>
      <img src="docs/images/card-dashboard-light.png" alt="Usage overview in light theme" width="100%" />
      <p>Weekly or custom-range request totals, cache hit rate, estimated cost, and a 53-week heatmap.</p>
    </td>
    <td>
      <img src="docs/images/card-dashboard-dark.png" alt="Usage overview in dark theme" width="100%" />
      <p>Adapts automatically to dark mode with per-model token, cost, and speed comparisons.</p>
    </td>
  </tr>
</table>

---

## Installation

> **Requirements**: Antigravity 2.0 installed and launched at least once, plus Node.js `>= 22.13` (automatically falls back to Antigravity's bundled `agy-node`). No `npm install` or administrator privileges required.

### Command Line (Recommended)

```powershell
# Windows (PowerShell)
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
# Or via npm script
npm run install:local
```

```sh
# macOS / Linux / WSL2
sh ./install.sh
```

The installer copies the plugin to `~/.gemini/config/plugins/agy-toolkit` and registers it in `~/.gemini/config/config.json` without force-closing Antigravity. Restart Antigravity once ready.

### Uninstall

```powershell
# Windows (pass --keep-settings to retain personal preferences)
powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1
```

```sh
# macOS / Linux / WSL2
sh ./uninstall.sh
```

---

## Architecture

```text
agy-toolkit/
├── plugin.json / package.json / project.json   # Manifests & offline autonomy config
├── hooks.json / rules/ / skills/               # Telemetry hook (disabled), rules & branch-session skill
├── sidecars/inspector/                         # Single unified sidecar (host bridge + Web UI + Prism)
├── lib/                                        # Native CDP host, UI, appearance, theme sync, healers, metrics & lifecycle
├── prism/                                      # Wallpaper Prism engine, local media server & host injectors
├── scripts/                                    # Install, uninstall, relaunch & release packaging scripts
└── tests/                                      # Native Node.js test suite (430+ tests)
```

---

## Privacy & Offline Autonomy

- **No Upstream Auto-Updates**: `project.json` leaves `githubUrl` empty and `autoCheckUpdates` / `autoInstallUpdates` default to `false`, preventing outbound update checks or remote overwrites.
- **Strict Data Separation**: Runtime settings, caches, Prism assets, and credentials live exclusively under `~/.gemini/antigravity/plugin_data/agy-toolkit/` and your OS credential store, never inside the repository. `.gitignore` explicitly blocks `.env*`, `*.pem`, `*.key`, `*credentials*.json`, `settings.json`, and `config.json`.
- **Credential Hygiene**: Proxy credentials and local API keys are stripped automatically from exported settings.

---

## Development & Testing

```bash
npm test                 # Run full native Node.js test suite
npm run install:local    # Install locally into ~/.gemini/config/plugins/agy-toolkit
npm run uninstall:local  # Remove local installation
npm run build:release    # Build local .bundle.gz + .sha256 package
```

---

## Acknowledgements & License

Licensed under the **MIT License** (see [LICENSE](LICENSE)). Built upon and inspired by:

- [WhiteBr1ck/agy-powertools](https://github.com/WhiteBr1ck/agy-powertools)
- [guuguo/antigravity-zh-launcher](https://github.com/guuguo/antigravity-zh-launcher)
- [azwosile/agy-wallpaper-prism](https://github.com/azwosile/agy-wallpaper-prism)
- [Anarcadia/chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)
- [ismnoiet/border-beam-ios](https://github.com/ismnoiet/border-beam-ios)
