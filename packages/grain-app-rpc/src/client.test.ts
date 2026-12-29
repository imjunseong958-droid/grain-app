import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import test from "node:test";
import { GrainRpcClient } from "./client.js";
import { APP_VERSION_SERIAL, PROTOCOL_VERSION } from "./protocol.js";

test("protocol constants match 0017", () => {
  assert.equal(APP_VERSION_SERIAL, "grain-app-0017");
  assert.equal(PROTOCOL_VERSION, "grain-rpc/0017");
});

test("GrainRpcClient chat.send round-trip", async () => {
  const clientToServer = new PassThrough();
  const serverToClient = new PassThrough();

  clientToServer.on("data", (chunk: Buffer) => {
    const req = JSON.parse(chunk.toString("utf8").trim()) as { id: number; method: string };
    if (req.method === "chat.send") {
      serverToClient.write(
        `${JSON.stringify({
          jsonrpc: "2.0",
          id: req.id,
          result: {
            reply: { role: "assistant", content: "hello back" },
            history_len: 2,
          },
        })}\n`,
      );
    }
  });

  const client = new GrainRpcClient(serverToClient, clientToServer);
  const res = await client.chatSend("hello");
  assert.equal(res.reply.content, "hello back");
  assert.equal(res.history_len, 2);
  client.close();
});
