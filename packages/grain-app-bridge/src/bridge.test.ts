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
    assert.equal(status.appVersion, "grain-app-0008");
    assert.equal(status.protocol, "grain-rpc/0008");
    assert.equal(status.transport, "stdio");
    assert.equal(status.health?.status, "ok");
    assert.equal(status.health?.kv_cache_bytes, 0);
    assert.equal(status.health?.sgd_steps, 0);
    assert.equal(status.version?.version_serial, "grain-cog-0008");

    const verified = await bridge.callRpc<{ ok: boolean; passed: number; total: number }>(
      "grain.verify_all",
    );
    assert.equal(verified.ok, true);
    assert.equal(verified.passed, 45);
    assert.equal(verified.total, 45);

    const ws = await bridge.callRpc<{ ok: boolean; strict_self_acceleration: boolean }>(
      "rsi.wake_sleep",
    );
    assert.equal(ws.ok, true);
    assert.equal(ws.strict_self_acceleration, true);

    const cmp = await bridge.callRpc<{ ok: boolean; hot_swapped: boolean }>(
      "compiler.optimize_swap",
    );
    assert.equal(cmp.ok, true);
    assert.equal(cmp.hot_swapped, true);
  } finally {
    await bridge.close();
  }
});
