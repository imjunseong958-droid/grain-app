# GRAIN-APP (`grain-app-0017`)

**`grain-app`** is the minimal TypeScript Electron desktop chat surface for [`grain-cog`](https://github.com/imjunseong958-droid/grain-cog) (`grain-cog-0017`), communicating with `graind` over NDJSON JSON-RPC 2.0 (`grain-rpc/0017`).

## Build, Test & Run

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
```

Environment overrides:
- `GRAIND_BIN`: Explicit path to `graind` binary.
- `GRAIND_SOCKET`: Unix socket path (default `/tmp/graind.sock`).

## License

Non-commercial research & evaluation use only. Commercial use, hosted SaaS/API deployment, and paid redistribution are prohibited without prior written permission. See [`LICENSE`](./LICENSE).
