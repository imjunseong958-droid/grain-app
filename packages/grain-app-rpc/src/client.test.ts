import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import test from "node:test";
import {
  APP_VERSION_SERIAL,
  CLI_TARGET,
  ENGINE_TARGET,
  GrainRpcClient,
  GrainRpcError,
  PROTOCOL_VERSION,
  canPromoteRSI,
  clampChebDegree,
  clampLoopSteps,
  clampResearchRounds,
  clampSweRounds,
  clampTapChannels,
  clampTapSteps,
  clampTreeDepth,
  isAllowedGhAction,
  isAllowedPaperSource,
  isAllowedVerifierKind,
  isValidBurnsideKind,
  isValidCommandGroup,
  isValidTransport,
} from "./index.js";

test("protocol serials are aligned to 0016", () => {
  assert.equal(APP_VERSION_SERIAL, "grain-app-0016");
  assert.equal(CLI_TARGET, "grain-cli-0016");
  assert.equal(ENGINE_TARGET, "grain-cog-0016");
  assert.equal(PROTOCOL_VERSION, "grain-rpc/0016");
  assert.equal(isAllowedPaperSource("openalex"), true);
  assert.equal(isAllowedPaperSource("paywall"), false);
  assert.equal(isAllowedGhAction("issues"), true);
  assert.equal(isAllowedGhAction("rm_rf"), false);
  assert.equal(clampResearchRounds(0), 1);
  assert.equal(clampResearchRounds(99), 16);
});

test("domain clamps and validators mirror grain-cli/internal/rpc", () => {
  assert.equal(clampTreeDepth(0), 1);
  assert.equal(clampTreeDepth(5), 5);
  assert.equal(clampTreeDepth(99), 10);

  assert.equal(clampChebDegree(1), 4);
  assert.equal(clampChebDegree(64), 64);
  assert.equal(clampChebDegree(512), 256);

  assert.equal(clampSweRounds(0), 1);
  assert.equal(clampSweRounds(3), 3);
  assert.equal(clampSweRounds(9), 5);

  assert.equal(clampTapChannels(1), 8);
  assert.equal(clampTapChannels(4096), 2048);
  assert.equal(clampTapSteps(0), 1);
  assert.equal(clampTapSteps(200), 128);
  assert.equal(clampLoopSteps(0), 1);
  assert.equal(clampLoopSteps(99), 8);

  assert.equal(isValidBurnsideKind("necklace"), true);
  assert.equal(isValidBurnsideKind("invalid"), false);
  assert.equal(isAllowedVerifierKind("cargo_test"), true);
  assert.equal(isAllowedVerifierKind("rm_rf"), false);
  assert.equal(isValidCommandGroup("prover"), true);
  assert.equal(isValidCommandGroup("unknown"), false);
  assert.equal(isValidTransport("unix"), true);
  assert.equal(isValidTransport("http"), false);

  assert.equal(canPromoteRSI(34, 36, 0, 0), true);
  assert.equal(canPromoteRSI(36, 35, 0, 0), false);
  assert.equal(canPromoteRSI(34, 36, 1, 0), false);
  assert.equal(canPromoteRSI(34, 36, 0, 16), false);
});

test("NDJSON JSON-RPC 2.0 round-trip and error handling", async () => {
  const toServer = new PassThrough();
  const toClient = new PassThrough();

  toServer.on("data", (chunk: Buffer) => {
    const lines = chunk.toString("utf8").split("\n").filter(Boolean);
    for (const line of lines) {
      const req = JSON.parse(line) as { id: number; method: string };
      if (req.method === "grain.health") {
        toClient.write(
          `${JSON.stringify({
            jsonrpc: "2.0",
            id: req.id,
            result: { status: "ok", kv_cache_bytes: 0, sgd_steps: 0 },
          })}\n`,
        );
      } else {
        toClient.write(
          `${JSON.stringify({
            jsonrpc: "2.0",
            id: req.id,
            error: { code: -32601, message: "method not found" },
          })}\n`,
        );
      }
    }
  });

  const client = new GrainRpcClient(toClient, toServer);
  const health = await client.call<{ status: string; kv_cache_bytes: number }>("grain.health");
  assert.equal(health.status, "ok");
  assert.equal(health.kv_cache_bytes, 0);

  await assert.rejects(
    () => client.call("does.not.exist"),
    (err: unknown) => err instanceof GrainRpcError && err.code === -32601,
  );

  await client.close();
});
