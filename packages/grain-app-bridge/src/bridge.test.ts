import assert from "node:assert/strict";
import test from "node:test";
import { GrainBridge } from "./bridge.js";

test("GrainBridge constructs with custom socket path", () => {
  const bridge = new GrainBridge({ socketPath: "/tmp/nonexistent-grain-test.sock" });
  assert.ok(bridge);
});
