# GRAIN-APP (`grain-app-0016`)

**`grain-app`** is the standalone TypeScript Electron desktop control surface for [`grain-cog`](https://github.com/imjunseong958-droid/grain-cog) (`grain-cog-0016`) and [`grain-cli`](https://github.com/imjunseong958-droid/grain-cli) (`grain-cli-0016`), communicating with `graind` over NDJSON JSON-RPC 2.0 (`grain-rpc/0016`) via Unix domain sockets, stdio, or TCP.

## Architecture

- **Rust (`grain-cog`)** — 36-engine Zero-SGD / Zero-KV cognitive runtime (`graind`) + Lean 4 proofs.
- **Go (`grain-cli`)** — Zero-dependency interactive research agent CLI, multi-source literature & GitHub tools, and daemon controller (`grain-cli-0016`).
- **TypeScript (`grain-app`)** — Local-first Electron desktop control plane (`grain-app-0016`):
  - `packages/grain-app-rpc` — Zero-external-dependency NDJSON JSON-RPC 2.0 client, protocol constants, and domain clamps matching `grain-cli/internal/rpc`.
  - `packages/grain-app-bridge` — Local host service managing `graind`/`grain-cli` binary discovery, daemon lifecycle, persistent RPC connections, and workspace Git diffs.
  - `packages/grain-app-desktop` — Electron Main + Preload exposing a strictly typed `window.grain` IPC surface (`contextIsolation: true`, `nodeIntegration: false`).
  - `packages/grain-app-ui` — React 19 + Vite + Tailwind CSS v4 workspace, agent/SWE thread timeline, Fock/Site/Prover/Diff inspector, and 36-engine verification dashboard.

## Build, Test & Run

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build

# Verify pure zero-axiom Lean 4 protocol & layer proofs + golden witnesses
pnpm verify:lean

# Launch desktop app (auto-discovers ../grain-cog/target/release/graind and ../grain-cli/bin/grain)
pnpm start
```

Environment overrides:
- `GRAIND_BIN`: Explicit path to `graind` binary.
- `GRAIN_CLI_BIN`: Explicit path to `grain` CLI binary.
- `GRAIND_SOCKET`: Unix socket path (default `/tmp/graind.sock`).

Releases and wire protocols follow 4-digit zero-padded serials (`grain-app-0016`, `grain-rpc/0016`), matching `grain-cog` and `grain-cli`.

## License

Non-commercial research & evaluation use only. Commercial use, hosted SaaS/API deployment, and paid redistribution are prohibited without prior written permission. See [`LICENSE`](./LICENSE).
