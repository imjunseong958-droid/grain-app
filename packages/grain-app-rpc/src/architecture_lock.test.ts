import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  APP_VERSION_SERIAL,
  CLI_TARGET,
  ENGINE_TARGET,
  PROTOCOL_VERSION,
  canLayerDependOn,
  clampChebDegree,
  clampTreeDepth,
  isAllowedIpcChannel,
  isValidTransport,
  type AppLayer,
} from "./protocol.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");

const LAYER_DIR: Record<AppLayer, string> = {
  rpc: "grain-app-rpc",
  bridge: "grain-app-bridge",
  desktop: "grain-app-desktop",
  ui: "grain-app-ui",
};

const PKG_TO_LAYER: Record<string, AppLayer> = {
  "@grain/app-rpc": "rpc",
  "@grain/app-bridge": "bridge",
  "@grain/app-desktop": "desktop",
  "@grain/app-ui": "ui",
};

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (
      (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) &&
      !entry.name.endsWith(".test.ts")
    ) {
      out.push(full);
    }
  }
  return out;
}

function extractImportSpecifiers(source: string): string[] {
  const specs: string[] = [];
  const regex = /(?:from|import)\s+["']([^"']+)["']/g;
  for (const match of source.matchAll(regex)) {
    if (match[1]) specs.push(match[1]);
  }
  return specs;
}

test("architecture lock: @grain/app-rpc has zero external runtime deps and browser-safe protocol", () => {
  const rpcPkg = JSON.parse(
    fs.readFileSync(path.join(repoRoot, "packages/grain-app-rpc/package.json"), "utf8"),
  ) as { dependencies?: Record<string, string> };

  const depCount = Object.keys(rpcPkg.dependencies ?? {}).length;
  assert.equal(
    depCount,
    0,
    `ARCHITECTURE LOCK VIOLATION: @grain/app-rpc must have zero runtime dependencies (found ${depCount})`,
  );

  const protocolSrc = fs.readFileSync(
    path.join(repoRoot, "packages/grain-app-rpc/src/protocol.ts"),
    "utf8",
  );
  assert.equal(
    protocolSrc.includes("node:"),
    false,
    "ARCHITECTURE LOCK VIOLATION: protocol.ts must remain browser-safe with zero node:* imports",
  );
});

test("architecture lock: strict 4-layer DAG across package.json and TypeScript imports", () => {
  const layers: AppLayer[] = ["rpc", "bridge", "desktop", "ui"];

  for (const fromLayer of layers) {
    const pkgDir = path.join(repoRoot, "packages", LAYER_DIR[fromLayer]);
    const pkgJson = JSON.parse(
      fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"),
    ) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    const allDeps = {
      ...(pkgJson.dependencies ?? {}),
      ...(pkgJson.devDependencies ?? {}),
    };

    for (const depName of Object.keys(allDeps)) {
      const targetLayer = PKG_TO_LAYER[depName];
      if (targetLayer) {
        assert.equal(
          canLayerDependOn(fromLayer, targetLayer),
          true,
          `ARCHITECTURE LOCK VIOLATION: package ${LAYER_DIR[fromLayer]} must not depend on ${depName}`,
        );
      }
      if (depName === "electron" && fromLayer !== "desktop") {
        assert.fail(
          `ARCHITECTURE LOCK VIOLATION: only grain-app-desktop may depend on electron (found in ${LAYER_DIR[fromLayer]})`,
        );
      }
    }

    const srcFiles = collectSourceFiles(path.join(pkgDir, "src"));
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      const rel = path.relative(repoRoot, file);
      for (const spec of extractImportSpecifiers(content)) {
        for (const [pkgName, targetLayer] of Object.entries(PKG_TO_LAYER)) {
          if (spec === pkgName || spec.startsWith(`${pkgName}/`)) {
            assert.equal(
              canLayerDependOn(fromLayer, targetLayer),
              true,
              `ARCHITECTURE LOCK VIOLATION: ${rel} imports forbidden layer ${spec}`,
            );
          }
        }

        if (fromLayer === "ui") {
          assert.equal(
            spec.startsWith("node:"),
            false,
            `ARCHITECTURE LOCK VIOLATION: UI renderer ${rel} must not import Node built-in ${spec}`,
          );
          assert.notEqual(
            spec,
            "electron",
            `ARCHITECTURE LOCK VIOLATION: UI renderer ${rel} must not import electron directly`,
          );
          assert.notEqual(
            spec,
            "@grain/app-rpc",
            `ARCHITECTURE LOCK VIOLATION: UI renderer ${rel} must import @grain/app-rpc/protocol instead of bare @grain/app-rpc`,
          );
        }

        if ((fromLayer === "rpc" || fromLayer === "bridge") && spec === "electron") {
          assert.fail(
            `ARCHITECTURE LOCK VIOLATION: ${rel} must not import electron`,
          );
        }
      }
    }
  }
});

test("architecture lock: Electron security isolation and IPC channel allowlist", () => {
  const mainSrc = fs.readFileSync(
    path.join(repoRoot, "packages/grain-app-desktop/src/main.ts"),
    "utf8",
  );
  assert.equal(
    mainSrc.includes("contextIsolation: true"),
    true,
    "ARCHITECTURE LOCK VIOLATION: Electron main.ts must enforce contextIsolation: true",
  );
  assert.equal(
    mainSrc.includes("nodeIntegration: false"),
    true,
    "ARCHITECTURE LOCK VIOLATION: Electron main.ts must enforce nodeIntegration: false",
  );

  const ipcSrc = fs.readFileSync(
    path.join(repoRoot, "packages/grain-app-desktop/src/ipc.ts"),
    "utf8",
  );
  const preloadSrc = fs.readFileSync(
    path.join(repoRoot, "packages/grain-app-desktop/src/preload.ts"),
    "utf8",
  );

  const handleChannels = [...ipcSrc.matchAll(/ipcMain\.handle\(\s*["']([^"']+)["']/g)].map(
    (m) => m[1] ?? "",
  );
  const invokeChannels = [...preloadSrc.matchAll(/ipcRenderer\.invoke\(\s*["']([^"']+)["']/g)].map(
    (m) => m[1] ?? "",
  );

  assert.ok(handleChannels.length > 0, "Expected registered ipcMain.handle channels");
  assert.ok(invokeChannels.length > 0, "Expected preload ipcRenderer.invoke channels");

  for (const ch of handleChannels) {
    assert.equal(
      isAllowedIpcChannel(ch),
      true,
      `ARCHITECTURE LOCK VIOLATION: unregistered IPC handler channel ${ch}`,
    );
  }
  for (const ch of invokeChannels) {
    assert.equal(
      isAllowedIpcChannel(ch),
      true,
      `ARCHITECTURE LOCK VIOLATION: unregistered preload IPC invoke channel ${ch}`,
    );
  }
});

test("architecture lock: Lean 4 golden_witnesses.json parity", () => {
  const goldenPath = path.join(repoRoot, "lean/golden_witnesses.json");
  const golden = JSON.parse(fs.readFileSync(goldenPath, "utf8")) as {
    app_version_serial: string;
    cli_target_serial: string;
    engine_target_serial: string;
    protocol_version: string;
    clamp_tree_depth: Array<{ input: number; clamped: number }>;
    clamp_cheb_degree: Array<{ input: number; clamped: number }>;
    transports: Array<{ mode: string; valid: boolean }>;
    ipc_channels: Array<{ channel: string; allowed: boolean }>;
    layer_edges: Array<{ from: AppLayer; to: AppLayer; allowed: boolean }>;
  };

  assert.equal(golden.app_version_serial, APP_VERSION_SERIAL);
  assert.equal(golden.cli_target_serial, CLI_TARGET);
  assert.equal(golden.engine_target_serial, ENGINE_TARGET);
  assert.equal(golden.protocol_version, PROTOCOL_VERSION);

  for (const row of golden.clamp_tree_depth) {
    assert.equal(clampTreeDepth(row.input), row.clamped);
  }
  for (const row of golden.clamp_cheb_degree) {
    assert.equal(clampChebDegree(row.input), row.clamped);
  }
  for (const row of golden.transports) {
    assert.equal(isValidTransport(row.mode), row.valid);
  }
  for (const row of golden.ipc_channels) {
    assert.equal(isAllowedIpcChannel(row.channel), row.allowed);
  }
  for (const row of golden.layer_edges) {
    assert.equal(canLayerDependOn(row.from, row.to), row.allowed);
  }
});
