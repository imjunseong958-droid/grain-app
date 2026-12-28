<!-- Managed conventions aligned with grain-cog and grain-cli -->
## Versioning & Protocol Alignment

- Version releases and wire protocols with 4-digit zero-padded serials matching `grain-cog` and `grain-cli` (`grain-app-0007`, `grain-cli-0007`, `grain-cog-0007`, `grain-rpc/0007`).
- Keep `packages/grain-app-rpc` strictly zero-external-dependency (Node.js built-ins only), mirroring `grain-cli/internal/rpc` clamping and allowlist invariants.
- Keep execution, process spawning, and filesystem access inside `packages/grain-app-bridge` / `packages/grain-app-desktop`; `packages/grain-app-ui` must only import `@grain/app-rpc/protocol` and talk through the typed preload IPC bridge (`architecture_lock.test.ts` enforces the 4-layer DAG).
- Keep all Lean 4 proofs in `lean/GrainAppProofs.lean` pure zero-axiom (`0 sorryAx`, zero external Lean packages) and keep `lean/golden_witnesses.json` bit-for-bit synced with `ExportWitnesses.lean`.
