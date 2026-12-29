import { execFile, spawn } from "node:child_process";
import fs from "node:fs";
import { promisify } from "node:util";
import {
  APP_VERSION_SERIAL,
  CLI_TARGET,
  ENGINE_TARGET,
  type FockStatsResult,
  type GrainHealthResult,
  GrainRpcClient,
  type GrainVersionResult,
  PROTOCOL_VERSION,
  type PortStatsResult,
  type TransportKind,
  clampResearchRounds,
  isAllowedGhAction,
  isAllowedPaperSource,
} from "@grain/app-rpc";

const execFileAsync = promisify(execFile);
import {
  defaultPidFilePath,
  defaultSocketPath,
  discoverGrainCliBinary,
  discoverGraindBinary,
} from "./discovery.js";
import { type WorkspaceGitSnapshot, inspectWorkspaceGit } from "./git.js";

export interface BridgeStatus {
  appVersion: string;
  cliTarget: string;
  engineTarget: string;
  protocol: string;
  graindBin: string | null;
  grainCliBin: string | null;
  socketPath: string;
  daemonRunning: boolean;
  transport: TransportKind | "offline";
  health: GrainHealthResult | null;
  version: GrainVersionResult | null;
  fockStats: FockStatsResult | null;
  portStats: PortStatsResult | null;
  error?: string;
}

export interface GrainBridgeOptions {
  graindBin?: string;
  grainCliBin?: string;
  socketPath?: string;
  pidFilePath?: string;
}

export class GrainBridge {
  private readonly socketPath: string;
  private readonly pidFilePath: string;
  private readonly explicitGraind?: string;
  private readonly explicitCli?: string;
  private client: GrainRpcClient | null = null;
  private activeTransport: TransportKind | "offline" = "offline";

  constructor(options: GrainBridgeOptions = {}) {
    this.socketPath = options.socketPath ?? defaultSocketPath();
    this.pidFilePath = options.pidFilePath ?? defaultPidFilePath();
    this.explicitGraind = options.graindBin;
    this.explicitCli = options.grainCliBin;
  }

  private async ensureClient(): Promise<GrainRpcClient> {
    if (this.client && !this.client.isClosed) {
      return this.client;
    }

    // Prefer running persistent graind Unix socket daemon first.
    try {
      this.client = await GrainRpcClient.dialUnix(this.socketPath, 800);
      this.activeTransport = "unix";
      return this.client;
    } catch {
      // Fall back to a persistent stdio child process.
    }

    const graindBin = discoverGraindBinary(this.explicitGraind);
    if (!graindBin) {
      this.activeTransport = "offline";
      throw new Error(
        "graind binary not found (set GRAIND_BIN or build ../grain-cog with cargo build --release -p grain-cogd)",
      );
    }

    this.client = GrainRpcClient.spawnStdio(graindBin);
    this.activeTransport = "stdio";
    return this.client;
  }

  async callRpc<T = unknown>(
    method: string,
    params: Record<string, unknown> = {},
    timeoutMs = 30_000,
  ): Promise<T> {
    const client = await this.ensureClient();
    return client.call<T>(method, params, timeoutMs);
  }

  async isDaemonReachable(): Promise<boolean> {
    try {
      const probe = await GrainRpcClient.dialUnix(this.socketPath, 500);
      await probe.call("grain.health", {}, 1500);
      await probe.close();
      return true;
    } catch {
      return false;
    }
  }

  async startDaemon(): Promise<{ started: boolean; pid?: number; socketPath: string }> {
    if (await this.isDaemonReachable()) {
      await this.resetClient();
      return { started: true, socketPath: this.socketPath };
    }

    const graindBin = discoverGraindBinary(this.explicitGraind);
    if (!graindBin) {
      throw new Error("graind binary not found; cannot start daemon");
    }

    const child = spawn(graindBin, ["serve", "--socket", this.socketPath], {
      detached: true,
      stdio: "ignore",
    });
    child.unref();
    if (child.pid) {
      fs.writeFileSync(this.pidFilePath, `${child.pid}`, { mode: 0o600 });
    }

    for (let i = 0; i < 24; i++) {
      if (await this.isDaemonReachable()) {
        await this.resetClient();
        return { started: true, pid: child.pid, socketPath: this.socketPath };
      }
      await new Promise((r) => setTimeout(r, 35));
    }

    return { started: false, pid: child.pid, socketPath: this.socketPath };
  }

  async stopDaemon(): Promise<{ stopped: boolean; pid?: number }> {
    await this.resetClient();
    if (!fs.existsSync(this.pidFilePath)) {
      return { stopped: false };
    }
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
    fs.rmSync(this.socketPath, { force: true });
    return { stopped: true, pid: Number.isFinite(pid) ? pid : undefined };
  }

  async getStatus(): Promise<BridgeStatus> {
    const graindBin = discoverGraindBinary(this.explicitGraind);
    const grainCliBin = discoverGrainCliBinary(this.explicitCli);
    const daemonRunning = await this.isDaemonReachable();

    try {
      const health = await this.callRpc<GrainHealthResult>("grain.health");
      const version = await this.callRpc<GrainVersionResult>("grain.version");
      const portStats = await this.callRpc<PortStatsResult>("port.stats");

      return {
        appVersion: APP_VERSION_SERIAL,
        cliTarget: CLI_TARGET,
        engineTarget: ENGINE_TARGET,
        protocol: PROTOCOL_VERSION,
        graindBin,
        grainCliBin,
        socketPath: this.socketPath,
        daemonRunning,
        transport: this.activeTransport,
        health,
        version,
        fockStats: null,
        portStats,
      };
    } catch (err) {
      return {
        appVersion: APP_VERSION_SERIAL,
        cliTarget: CLI_TARGET,
        engineTarget: ENGINE_TARGET,
        protocol: PROTOCOL_VERSION,
        graindBin,
        grainCliBin,
        socketPath: this.socketPath,
        daemonRunning,
        transport: "offline",
        health: null,
        version: null,
        fockStats: null,
        portStats: null,
        error: (err as Error).message,
      };
    }
  }

  async getWorkspaceGit(root: string): Promise<WorkspaceGitSnapshot> {
    return inspectWorkspaceGit(root);
  }

  private async runGrainCliJson(args: string[], timeoutMs = 45_000): Promise<unknown> {
    const cliBin = discoverGrainCliBinary(this.explicitCli);
    if (!cliBin) {
      throw new Error("grain CLI binary not found (set GRAIN_CLI_BIN or build ../grain-cli)");
    }
    const { stdout } = await execFileAsync(cliBin, args, {
      timeout: timeoutMs,
      maxBuffer: 8 * 1024 * 1024,
    });
    return JSON.parse(stdout.trim()) as unknown;
  }

  async runCliPapers(opts: {
    query: string;
    source?: string;
    max?: number;
  }): Promise<unknown> {
    const source = opts.source ?? "all";
    if (!isAllowedPaperSource(source)) {
      throw new Error(`Disallowed paper source: ${source}`);
    }
    const max = Math.max(1, Math.min(15, Math.trunc(opts.max ?? 3)));
    return this.runGrainCliJson([
      "papers",
      "search",
      "--query",
      opts.query,
      "--source",
      source,
      "--max",
      String(max),
    ]);
  }

  async runCliGh(opts: {
    action: string;
    repo?: string;
    query?: string;
    state?: string;
    limit?: number;
  }): Promise<unknown> {
    if (!isAllowedGhAction(opts.action)) {
      throw new Error(`Disallowed gh action: ${opts.action}`);
    }
    const args = ["gh", opts.action];
    if (opts.repo) args.push("--repo", opts.repo);
    if (opts.query) args.push("--query", opts.query);
    if (opts.state) args.push("--state", opts.state);
    if (opts.limit) args.push("--limit", String(Math.max(1, Math.min(30, Math.trunc(opts.limit)))));
    return this.runGrainCliJson(args, 25_000);
  }

  async runCliResearch(opts: {
    goal: string;
    rounds?: number;
    source?: string;
    root?: string;
  }): Promise<unknown> {
    const source = opts.source ?? "all";
    if (!isAllowedPaperSource(source)) {
      throw new Error(`Disallowed paper source: ${source}`);
    }
    const rounds = clampResearchRounds(opts.rounds ?? 2);
    const args = [
      "research",
      "run",
      "--goal",
      opts.goal,
      "--rounds",
      String(rounds),
      "--source",
      source,
      "--max-papers",
      "2",
    ];
    if (opts.root) args.push("--root", opts.root);
    return this.runGrainCliJson(args, 120_000);
  }

  async resetClient(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
    }
    this.activeTransport = "offline";
  }

  async close(): Promise<void> {
    await this.resetClient();
  }
}
