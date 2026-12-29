import { type ChildProcess, spawn } from "node:child_process";
import net from "node:net";
import readline from "node:readline";
import type { Readable, Writable } from "node:stream";

export interface JsonRpcErrorPayload {
  code: number;
  message: string;
}

export class GrainRpcError extends Error {
  readonly code: number;

  constructor(code: number, message: string) {
    super(`grain-rpc error ${code}: ${message}`);
    this.name = "GrainRpcError";
    this.code = code;
  }
}

interface RequestEnvelope {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params: Record<string, unknown>;
}

interface ResponseEnvelope {
  jsonrpc?: string;
  id?: number;
  result?: unknown;
  error?: JsonRpcErrorPayload;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (err: Error) => void;
}

export class GrainRpcClient {
  private nextId = 0;
  private readonly rl: readline.Interface;
  private readonly writer: Writable;
  private readonly closers: Array<() => Promise<void> | void>;
  private readonly pending = new Map<number, PendingRequest>();
  private queue: Promise<void> = Promise.resolve();
  private closed = false;

  constructor(
    reader: Readable,
    writer: Writable,
    closers: Array<() => Promise<void> | void> = [],
  ) {
    this.writer = writer;
    this.closers = closers;
    this.rl = readline.createInterface({ input: reader, crlfDelay: Number.POSITIVE_INFINITY });

    this.rl.on("line", (line) => {
      if (!line.trim()) return;
      let resp: ResponseEnvelope;
      try {
        resp = JSON.parse(line) as ResponseEnvelope;
      } catch (err) {
        this.rejectAll(new Error(`Invalid JSON-RPC line: ${(err as Error).message}`));
        return;
      }
      if (typeof resp.id !== "number") return;
      const entry = this.pending.get(resp.id);
      if (!entry) return;
      this.pending.delete(resp.id);
      if (resp.error) {
        entry.reject(new GrainRpcError(resp.error.code, resp.error.message));
      } else if (resp.result === undefined) {
        entry.reject(new Error("Empty JSON-RPC result"));
      } else {
        entry.resolve(resp.result);
      }
    });

    const onDisconnect = (err?: Error) => {
      if (!this.closed) {
        this.closed = true;
        this.rejectAll(err ?? new Error("graind connection closed"));
      }
    };

    this.rl.on("close", () => onDisconnect());
    reader.on("error", (err) => onDisconnect(err));
    writer.on("error", (err) => onDisconnect(err));
  }

  static dialUnix(socketPath: string, timeoutMs = 3000): Promise<GrainRpcClient> {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ path: socketPath });
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error(`Timed out dialing graind unix socket ${socketPath}`));
      }, timeoutMs);

      socket.once("connect", () => {
        clearTimeout(timer);
        resolve(
          new GrainRpcClient(socket, socket, [
            () => {
              socket.end();
              socket.destroy();
            },
          ]),
        );
      });

      socket.once("error", (err) => {
        clearTimeout(timer);
        reject(new Error(`dial graind unix socket ${socketPath}: ${err.message}`));
      });
    });
  }

  static dialTcp(host: string, port: number, timeoutMs = 3000): Promise<GrainRpcClient> {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection({ host, port });
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new Error(`Timed out dialing graind tcp ${host}:${port}`));
      }, timeoutMs);

      socket.once("connect", () => {
        clearTimeout(timer);
        resolve(
          new GrainRpcClient(socket, socket, [
            () => {
              socket.end();
              socket.destroy();
            },
          ]),
        );
      });

      socket.once("error", (err) => {
        clearTimeout(timer);
        reject(new Error(`dial graind tcp ${host}:${port}: ${err.message}`));
      });
    });
  }

  static spawnStdio(graindBin: string): GrainRpcClient {
    const child: ChildProcess = spawn(graindBin, ["stdio"], {
      stdio: ["pipe", "pipe", "pipe"],
    });
    if (!child.stdin || !child.stdout) {
      child.kill();
      throw new Error(`Failed to open stdio pipes for graind (${graindBin})`);
    }
    return new GrainRpcClient(child.stdout, child.stdin, [
      () => {
        child.stdin?.end();
        if (!child.killed) {
          child.kill("SIGTERM");
        }
      },
    ]);
  }

  get isClosed(): boolean {
    return this.closed;
  }

  call<T = unknown>(
    method: string,
    params: Record<string, unknown> = {},
    timeoutMs = 30_000,
  ): Promise<T> {
    const run = async (): Promise<T> => {
      if (this.closed) {
        throw new Error("GrainRpcClient is closed");
      }
      const id = ++this.nextId;
      const req: RequestEnvelope = {
        jsonrpc: "2.0",
        id,
        method,
        params,
      };
      const payload = `${JSON.stringify(req)}\n`;

      return new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error(`grain-rpc timeout (${timeoutMs}ms) calling ${method}`));
        }, timeoutMs);

        this.pending.set(id, {
          resolve: (val) => {
            clearTimeout(timer);
            resolve(val as T);
          },
          reject: (err) => {
            clearTimeout(timer);
            reject(err);
          },
        });

        this.writer.write(payload, (err) => {
          if (err) {
            clearTimeout(timer);
            this.pending.delete(id);
            reject(new Error(`write grain-rpc request: ${err.message}`));
          }
        });
      });
    };

    const next = this.queue.then(run, run);
    this.queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    this.rejectAll(new Error("GrainRpcClient closed"));
    this.rl.close();
    for (const closer of this.closers) {
      await closer();
    }
  }

  private rejectAll(err: Error): void {
    for (const entry of this.pending.values()) {
      entry.reject(err);
    }
    this.pending.clear();
  }
}
