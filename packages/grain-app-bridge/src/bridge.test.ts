import assert from "node:assert/strict";
import test from "node:test";
import { GrainBridge, discoverGraindBinary } from "./index.js";

test("bridge connects to local graind when available", async (t) => {
  const graindBin = discoverGraindBinary();
  if (!graindBin) {
    t.skip("graind binary not built locally");
    return;
  }

  const bridge = new GrainBridge({
    graindBin,
    socketPath: "/tmp/graind-test-nonexistent.sock",
  });

  try {
    const status = await bridge.getStatus();
    assert.equal(status.appVersion, "grain-app-0010");
    assert.equal(status.protocol, "grain-rpc/0010");
    assert.equal(status.transport, "stdio");
    assert.equal(status.health?.status, "ok");
    assert.equal(status.health?.kv_cache_bytes, 0);
    assert.equal(status.health?.sgd_steps, 0);
    assert.equal(status.version?.version_serial, "grain-cog-0010");

    const verified = await bridge.callRpc<{ ok: boolean; passed: number; total: number }>(
      "grain.verify_all",
    );
    assert.equal(verified.ok, true);
    assert.equal(verified.passed, 57);
    assert.equal(verified.total, 57);

    const ws = await bridge.callRpc<{ ok: boolean; strict_self_acceleration: boolean }>(
      "rsi.wake_sleep",
    );
    assert.equal(ws.ok, true);
    assert.equal(ws.strict_self_acceleration, true);

    const cmp = await bridge.callRpc<{ ok: boolean; hot_swapped: boolean }>(
      "compiler.simd_hotswap",
      { elements: 8192 },
    );
    assert.equal(cmp.ok, true);
    assert.equal(cmp.hot_swapped, true);

    const autoRsi = await bridge.callRpc<{ ok: boolean; safety_violations_blocked: number }>(
      "rsi.autopoietic_cycle",
    );
    assert.equal(autoRsi.ok, true);
    assert.equal(autoRsi.safety_violations_blocked, 5);

    const w6Prover = await bridge.callRpc<{ ok: boolean }>("prover.egraph_lean_bench");
    assert.equal(w6Prover.ok, true);

    const w6Percept = await bridge.callRpc<{ ok: boolean }>("percept.se2_discocat_bench");
    assert.equal(w6Percept.ok, true);

    const w6Causal = await bridge.callRpc<{ ok: boolean }>("causal.zonotope_cyclic_bench");
    assert.equal(w6Causal.ok, true);
  } finally {
    await bridge.close();
  }
});
