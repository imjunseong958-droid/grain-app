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
    assert.equal(status.appVersion, "grain-app-0007");
    assert.equal(status.protocol, "grain-rpc/0007");
    assert.equal(status.transport, "stdio");
    assert.equal(status.health?.status, "ok");
    assert.equal(status.health?.kv_cache_bytes, 0);
    assert.equal(status.health?.sgd_steps, 0);
    assert.equal(status.version?.version_serial, "grain-cog-0007");

    const verified = await bridge.callRpc<{ ok: boolean; passed: number; total: number }>(
      "grain.verify_all",
    );
    assert.equal(verified.ok, true);
    assert.equal(verified.passed, 36);
    assert.equal(verified.total, 36);
  } finally {
    await bridge.close();
  }
});
