import { type ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import net from "node:net";
import readline from "node:readline";
import type { Readable, Writable } from "node:stream";
import type {
  ChatHistoryResult,
  ChatSendResult,
  HealthResult,
  RpcRequest,
  RpcResponse,
} from "./protocol.js";

export class GrainRpcError extends Error {
  readonly code: number;
  constructor(code: number, message: string) {
    super(`RPC error ${code}: ${message}`);
    this.name = "GrainRpcError";
    this.code = code;
  }
}

interface PendingCall {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
}

export class GrainRpcClient {
  private nextId = 1;
  private readonly pending = new Map<number, PendingCall>();
  private readonly rl: readline.Interface;
  private closed = false;

  constructor(
    private readonly reader: Readable,
    private readonly writer: Writable,
    private readonly onClose?: () => void,
  ) {
    this.rl = readline.createInterface({ input: this.reader, crlfDelay: Number.POSITIVE_INFINITY });
    this.rl.on("line", (line) => this.handleLine(line));
    this.rl.on("close", () => this.rejectAll(new Error("RPC stream closed")));
  }

  static dialUnix(socketPath: string): Promise<GrainRpcClient> {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ path: socketPath });
      socket.once("connect", () => {
        resolve(new GrainRpcClient(socket, socket, () => socket.end()));
      });
      socket.once("error", reject);
    });
  }

  static dialTcp(host: string, port: number): Promise<GrainRpcClient> {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ host, port });
      socket.once("connect", () => {
        resolve(new GrainRpcClient(socket, socket, () => socket.end()));
      });
      socket.once("error", reject);
    });
  }

  static spawnStdio(graindBin: string): GrainRpcClient {
    const child: ChildProcessWithoutNullStreams = spawn(graindBin, ["stdio"], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    return new GrainRpcClient(child.stdout, child.stdin, () => {
      child.stdin.end();
      child.kill();
    });
  }

  call<T = unknown>(method: string, params?: unknown): Promise<T> {
    if (this.closed) {
      return Promise.reject(new Error("RPC client is closed"));
    }
    const id = this.nextId++;
    const req: RpcRequest =
      params === undefined
        ? { jsonrpc: "2.0", id, method }
        : { jsonrpc: "2.0", id, method, params };
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (v: unknown) => void,
        reject,
      });
      this.writer.write(`${JSON.stringify(req)}\n`, (err) => {
        if (err) {
          this.pending.delete(id);
          reject(err);
        }
      });
    });
  }

  health(): Promise<HealthResult> {
    return this.call<HealthResult>("grain.health");
  }

  chatSend(message: string): Promise<ChatSendResult> {
    return this.call<ChatSendResult>("chat.send", { message });
  }

  chatHistory(): Promise<ChatHistoryResult> {
    return this.call<ChatHistoryResult>("chat.history");
  }

  chatReset(): Promise<{ reset: boolean }> {
    return this.call<{ reset: boolean }>("chat.reset");
  }

  searchIngest(id: string, text: string): Promise<{ doc_count: number; corpus_bytes: number }> {
    return this.call<{ doc_count: number; corpus_bytes: number }>("search.ingest", { id, text });
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.rl.close();
    this.onClose?.();
    this.rejectAll(new Error("RPC client closed"));
  }

  private handleLine(line: string): void {
    if (!line.trim()) return;
    let parsed: RpcResponse;
    try {
      parsed = JSON.parse(line) as RpcResponse;
    } catch {
      return;
    }
    if (typeof parsed.id !== "number") return;
    const entry = this.pending.get(parsed.id);
    if (!entry) return;
    this.pending.delete(parsed.id);
    if (parsed.error) {
      entry.reject(new GrainRpcError(parsed.error.code, parsed.error.message));
    } else {
      entry.resolve(parsed.result);
    }
  }

  private rejectAll(err: Error): void {
    for (const entry of this.pending.values()) {
      entry.reject(err);
    }
    this.pending.clear();
  }
}
