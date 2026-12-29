import type {
  FockStatsResult,
  GrainHealthResult,
  GrainVerifyAllResult,
  GrainVersionResult,
  PortStatsResult,
  TransportKind,
} from "@grain/app-rpc/protocol";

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

export interface GitFileStatus {
  code: string;
  path: string;
}

export interface WorkspaceGitSnapshot {
  isGitRepo: boolean;
  root: string;
  branch: string;
  files: GitFileStatus[];
  diff: string;
  error?: string;
}

export type ComposerMode =
  | "research.plan"
  | "research.run"
  | "papers.search"
  | "gh.tool"
  | "agent.step"
  | "swe.localize"
  | "prover.verify_lean"
  | "verifier.run"
  | "multimodal.step"
  | "rsi.certify"
  | "raw";

export interface TimelineEntry {
  id: string;
  timestamp: string;
  method: string;
  params: Record<string, unknown>;
  durationMs: number;
  ok: boolean;
  result?: unknown;
  error?: string;
}

export interface GrainDesktopApi {
  getStatus: () => Promise<BridgeStatus>;
  callRpc: <T = unknown>(method: string, params?: Record<string, unknown>) => Promise<T>;
  startDaemon: () => Promise<{ started: boolean; pid?: number; socketPath: string }>;
  stopDaemon: () => Promise<{ stopped: boolean; pid?: number }>;
  inspectGit: (root: string) => Promise<WorkspaceGitSnapshot>;
  getDefaultWorkspaces: () => Promise<string[]>;
  pickWorkspace: () => Promise<string | null>;
  searchPapers: (opts: { query: string; source?: string; max?: number }) => Promise<unknown>;
  runGh: (opts: {
    action: string;
    repo?: string;
    query?: string;
    state?: string;
    limit?: number;
  }) => Promise<unknown>;
  runResearch: (opts: {
    goal: string;
    rounds?: number;
    source?: string;
    root?: string;
  }) => Promise<unknown>;
}

declare global {
  interface Window {
    grain?: GrainDesktopApi;
  }
}

export type { GrainVerifyAllResult };
