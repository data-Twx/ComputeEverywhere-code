<p align="center">
  <a href="https://opencode.ai">
    <picture>
      <source srcset="packages/console/app/src/asset/logo-ornate-dark.svg" media="(prefers-color-scheme: dark)">
      <source srcset="packages/console/app/src/asset/logo-ornate-light.svg" media="(prefers-color-scheme: light)">
      <img src="packages/console/app/src/asset/logo-ornate-light.svg" alt="OpenCode logo">
    </picture>
  </a>
</p>
<p align="center">The open source AI coding agent.</p>
<p align="center">
  <a href="https://opencode.ai/discord"><img alt="Discord" src="https://img.shields.io/discord/1391832426048651334?style=flat-square&label=discord" /></a>
  <a href="https://www.npmjs.com/package/opencode-ai"><img alt="npm" src="https://img.shields.io/npm/v/opencode-ai?style=flat-square" /></a>
  <a href="https://github.com/anomalyco/opencode/actions/workflows/publish.yml"><img alt="Build status" src="https://img.shields.io/github/actions/workflow/status/anomalyco/opencode/publish.yml?style=flat-square&branch=dev" /></a>
</p>

---

# 🔌 Intégration ComputeEverywhere (branche `2.0`)

Ce fork ajoute une intégration cliente locale avec l’API ComputeEverywhere (CE). Le notebook Python est soumis comme job distant uniquement; aucune exécution locale de secours n’est prévue. À l’état actuel, les routes Django de jobs enregistrent des demandes `pending` sans worker : elles ne démarrent donc aucun calcul. Le notebook locataire reste désactivé jusqu’à disponibilité d’un worker isolé et validation sécurité.

## 📦 État actuel des modules

| Module | Fichier | Statut |
|--------|---------|--------|
| 1. Contrat Compute | `packages/core/src/compute/contract.ts` | 🟡 Contrat client/session et job pending |
| 2. Transport HTTP | `packages/core/src/compute/transport.ts` | 🟡 JWT, erreurs HTTP; API jobs locale sans worker |
| 3. Outil Python OpenCode | `packages/opencode/src/tool/compute.ts` | 🟡 Permissionné; ne doit pas être considéré comme exécuteur fonctionnel |
| 4. Suivi de job | `packages/core/src/compute/ui.ts` | 🟡 Polling d’une API sans worker |
| 5. Configuration CE | `packages/core/src/compute/config.ts` | 🟡 Lecture de réservation; création workspace désactivée |

## 📘 Pense-bête pour le dev API CE

**Fichier** : [`COMPUTE_EVERYWHERE_INTEGRATION.md`](./COMPUTE_EVERYWHERE_INTEGRATION.md)

Contenu : endpoints Django actuellement disponibles et file jobs `pending` (sans exécution), authentification JWT locataire, payloads et limites sécurité. Le proxy WSS, le worker d’exécution et le streaming des logs restent indisponibles.

### Cloner et tester en local

```bash
# HTTPS (recommandé sous Windows — le clone SSH échoue avec Permission denied (publickey))
git clone https://github.com/data-Twx/ComputeEverywhere-code.git
cd ComputeEverywhere-code
git checkout 2.0
pnpm install
pnpm test
```

### Ordre de travail conseillé

1. **Module 3 (`tools.ts`)** — priorité, critique pour le notebook Python
2. Tester avec des **mocks** avant les appels réels à l'API CE
3. Modules 4 et 5 (UI temps réel, configuration)
4. Mettre à jour `COMPUTE_EVERYWHERE_INTEGRATION.md` au fil de l'eau

### Points d'attention

- Décision en suspens : câbler le notebook sur `sessions/access` + `workspace` malgré `proxy_not_configured`, ou limiter le client aux machines/réservations.
- Valider les entrées (taille du code, des résultats) et standardiser les erreurs via `ComputeError`.

---

### Installation (upstream OpenCode)

```bash
# YOLO
curl -fsSL https://opencode.ai/install | bash

# Package managers
npm i -g opencode-ai@latest        # or bun/pnpm/yarn
scoop install opencode             # Windows
choco install opencode             # Windows
brew install anomalyco/tap/opencode # macOS and Linux (recommended, always up to date)
brew install opencode              # macOS and Linux (official brew formula, updated less)
sudo pacman -S opencode            # Arch Linux (Stable)
paru -S opencode-bin               # Arch Linux (Latest from AUR)
mise use -g opencode               # Any OS
nix run nixpkgs#opencode           # or github:anomalyco/opencode for latest dev branch
```

> [!TIP]
> Remove versions older than 0.1.x before installing.

### Desktop App (BETA)

OpenCode is also available as a desktop application. Download directly from the [releases page](https://github.com/anomalyco/opencode/releases) or [opencode.ai/download](https://opencode.ai/download).

| Platform              | Download                              |
| --------------------- | ------------------------------------- |
| macOS (Apple Silicon) | `opencode-desktop-darwin-aarch64.dmg` |
| macOS (Intel)         | `opencode-desktop-darwin-x64.dmg`     |
| Windows               | `opencode-desktop-windows-x64.exe`    |
| Linux                 | `.deb`, `.rpm`, or AppImage           |

```bash
# macOS (Homebrew)
brew install --cask opencode-desktop
# Windows (Scoop)
scoop bucket add extras; scoop install extras/opencode-desktop
```

#### Installation Directory

The install script respects the following priority order for the installation path:

1. `$OPENCODE_INSTALL_DIR` - Custom installation directory
2. `$XDG_BIN_DIR` - XDG Base Directory Specification compliant path
3. `$HOME/bin` - Standard user binary directory (if it exists or can be created)
4. `$HOME/.opencode/bin` - Default fallback

```bash
# Examples
OPENCODE_INSTALL_DIR=/usr/local/bin curl -fsSL https://opencode.ai/install | bash
XDG_BIN_DIR=$HOME/.local/bin curl -fsSL https://opencode.ai/install | bash
```

### Agents

OpenCode includes two built-in agents you can switch between with the `Tab` key.

- **build** - Default, full-access agent for development work
- **plan** - Read-only agent for analysis and code exploration
  - Denies file edits by default
  - Asks permission before running bash commands
  - Ideal for exploring unfamiliar codebases or planning changes

Also included is a **general** subagent for complex searches and multistep tasks.
This is used internally and can be invoked using `@general` in messages.

Learn more about [agents](https://opencode.ai/docs/agents).

### Documentation

For more info on how to configure OpenCode, [**head over to our docs**](https://opencode.ai/docs).

### Contributing

If you're interested in contributing to OpenCode, please read our [contributing docs](./CONTRIBUTING.md) before submitting a pull request.

### Building on OpenCode

If you are working on a project that's related to OpenCode and is using "opencode" as part of its name, for example "opencode-dashboard" or "opencode-mobile", please add a note to your README to clarify that it is not built by the OpenCode team and is not affiliated with us in any way.

### FAQ

#### How is this different from Claude Code?

It's very similar to Claude Code in terms of capability. Here are the key differences:

- 100% open source
- Not coupled to any provider. Although we recommend the models we provide through [OpenCode Zen](https://opencode.ai/zen), OpenCode can be used with Claude, OpenAI, Google, or even local models. As models evolve, the gaps between them will close and pricing will drop, so being provider-agnostic is important.
- Out-of-the-box LSP support
- A focus on TUI. OpenCode is built by neovim users and the creators of [terminal.shop](https://terminal.shop); we are going to push the limits of what's possible in the terminal.
- A client/server architecture. This, for example, can allow OpenCode to run on your computer while you drive it remotely from a mobile app, meaning that the TUI frontend is just one of the possible clients.

---

**Join our community** [Discord](https://discord.gg/opencode) | [X.com](https://x.com/opencode)
