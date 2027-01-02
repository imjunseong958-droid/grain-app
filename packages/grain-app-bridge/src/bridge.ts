import { spawn } from "node:child_process";
import fs from "node:fs";
import {
  type ChatHistoryResult,
  type ChatSendResult,
  GrainRpcClient,
  type HealthResult,
} from "@grain/app-rpc";
import { defaultPidFilePath, defaultSocketPath, discoverGraindBinary } from "./discovery.js";

export interface DaemonStatus {
  running: boolean;
  socketPath: string;
  graindBin: string | null;
  health: HealthResult | null;
}

export class GrainBridge {
  private client: GrainRpcClient | null = null;
  private readonly socketPath: string;
  private readonly pidFilePath: string;

  constructor(options?: { socketPath?: string; pidFilePath?: string }) {
    this.socketPath = options?.socketPath ?? defaultSocketPath();
    this.pidFilePath = options?.pidFilePath ?? defaultPidFilePath();
  }

  async status(): Promise<DaemonStatus> {
    const graindBin = discoverGraindBinary();
    try {
      const client = await this.ensureClient();
      const health = await client.health();
      return { running: true, socketPath: this.socketPath, graindBin, health };
    } catch {
      this.dropClient();
      return { running: false, socketPath: this.socketPath, graindBin, health: null };
    }
  }

  async startDaemon(): Promise<DaemonStatus> {
    const current = await this.status();
    if (current.running) return current;

    const bin = discoverGraindBinary();
    if (!bin) {
      throw new Error("graind binary not found (build ../grain-engine or set GRAIND_BIN)");
    }

    const child = spawn(bin, ["serve", "--socket", this.socketPath], {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    if (child.pid) {
      fs.writeFileSync(this.pidFilePath, String(child.pid), { mode: 0o600 });
    }

    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 40));
      const next = await this.status();
      if (next.running) return next;
    }
    return this.status();
  }

  async stopDaemon(): Promise<DaemonStatus> {
    this.dropClient();
    if (fs.existsSync(this.pidFilePath)) {
      const raw = fs.readFileSync(this.pidFilePath, "utf8").trim();
      const pid = Number.parseInt(raw, 10);
      if (Number.isFinite(pid)) {
        try {
          process.kill(pid, "SIGTERM");
        } catch {
          // Process already exited.
        }
      }
      fs.rmSync(this.pidFilePath, { force: true });
    }
    fs.rmSync(this.socketPath, { force: true });
    return this.status();
  }

  async sendMessage(message: string): Promise<ChatSendResult> {
    const client = await this.ensureClient();
    return client.chatSend(message);
  }

  async getHistory(): Promise<ChatHistoryResult> {
    const client = await this.ensureClient();
    return client.chatHistory();
  }

  async resetChat(): Promise<{ reset: boolean }> {
    const client = await this.ensureClient();
    return client.chatReset();
  }

  async searchIngest(
    id: string,
    text: string,
  ): Promise<{ doc_count: number; corpus_bytes: number }> {
    const client = await this.ensureClient();
    return client.searchIngest(id, text);
  }

  async rpcCall<T = unknown>(method: string, params?: unknown): Promise<T> {
    const client = await this.ensureClient();
    return client.call<T>(method, params);
  }

  async close(): Promise<void> {
    this.dropClient();
  }

  private async ensureClient(): Promise<GrainRpcClient> {
    if (this.client) return this.client;
    try {
      this.client = await GrainRpcClient.dialUnix(this.socketPath);
      return this.client;
    } catch {
      const bin = discoverGraindBinary();
      if (!bin) {
        throw new Error("graind daemon not running and binary not found");
      }
      this.client = GrainRpcClient.spawnStdio(bin);
      return this.client;
    }
  }

  private dropClient(): void {
    if (this.client) {
      this.client.close();
      this.client = null;
    }
  }
}
