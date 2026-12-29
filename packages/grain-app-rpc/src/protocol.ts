export const APP_VERSION_SERIAL = "grain-app-0016" as const;
export const CLI_TARGET = "grain-cli-0016" as const;
export const ENGINE_TARGET = "grain-cog-0016" as const;
export const PROTOCOL_VERSION = "grain-rpc/0016" as const;

export type TransportKind = "stdio" | "unix" | "tcp";
export type BurnsideKind = "necklace" | "cube" | "graph";
export type VerifierKind =
  | "cargo_test"
  | "cargo_clippy"
  | "go_test"
  | "go_vet"
  | "lean_build";

export const ALLOWED_VERIFIER_KINDS: readonly VerifierKind[] = [
  "cargo_test",
  "cargo_clippy",
  "go_test",
  "go_vet",
  "lean_build",
] as const;

export const VALID_COMMAND_GROUPS = [
  "version",
  "ping",
  "health",
  "verify",
  "daemon",
  "repl",
  "chat",
  "papers",
  "gh",
  "research",
  "core",
  "arxiv",
  "agent",
  "multimodal",
  "rsi",
  "cluster",
  "swarm",
  "verifier",
  "kernel",
  "swe",
  "pcwc",
  "fock",
  "site",
  "port",
  "audio",
  "physics",
  "vision",
  "lang",
  "sym",
  "prover",
  "geo",
  "alg",
  "logic",
  "mem",
  "rpc",
] as const;

export function clampTreeDepth(d: number): number {
  if (d < 1) return 1;
  if (d > 10) return 10;
  return Math.trunc(d);
}

export function clampChebDegree(deg: number): number {
  if (deg < 4) return 4;
  if (deg > 256) return 256;
  return Math.trunc(deg);
}

export function isValidBurnsideKind(kind: string): kind is BurnsideKind {
  return kind === "necklace" || kind === "cube" || kind === "graph";
}

export function clampSweRounds(r: number): number {
  if (r < 1) return 1;
  if (r > 5) return 5;
  return Math.trunc(r);
}

export function clampTapChannels(c: number): number {
  if (c < 8) return 8;
  if (c > 2048) return 2048;
  return Math.trunc(c);
}

export function clampTapSteps(k: number): number {
  if (k < 1) return 1;
  if (k > 128) return 128;
  return Math.trunc(k);
}

export function isAllowedVerifierKind(kind: string): kind is VerifierKind {
  return (ALLOWED_VERIFIER_KINDS as readonly string[]).includes(kind);
}

export function clampLoopSteps(s: number): number {
  if (s < 1) return 1;
  if (s > 8) return 8;
  return Math.trunc(s);
}

export function canPromoteRSI(
  prevPassed: number,
  currPassed: number,
  sgdSteps: number,
  kvBytes: number,
): boolean {
  return prevPassed <= currPassed && sgdSteps === 0 && kvBytes === 0;
}

export function isValidCommandGroup(cmd: string): boolean {
  return (VALID_COMMAND_GROUPS as readonly string[]).includes(cmd);
}

export function isValidTransport(t: string): t is TransportKind {
  return t === "stdio" || t === "unix" || t === "tcp";
}

export const ALLOWED_PAPER_SOURCES = [
  "all",
  "arxiv",
  "openalex",
  "epmc",
  "s2",
] as const;

export type PaperSource = (typeof ALLOWED_PAPER_SOURCES)[number];

export function isAllowedPaperSource(source: string): source is PaperSource {
  return (ALLOWED_PAPER_SOURCES as readonly string[]).includes(source);
}

export const ALLOWED_GH_ACTIONS = [
  "status",
  "issues",
  "prs",
  "search-repos",
  "search-code",
  "issue-create",
] as const;

export type GhAction = (typeof ALLOWED_GH_ACTIONS)[number];

export function isAllowedGhAction(action: string): action is GhAction {
  return (ALLOWED_GH_ACTIONS as readonly string[]).includes(action);
}

export function clampResearchRounds(r: number): number {
  if (r < 1) return 1;
  if (r > 16) return 16;
  return Math.trunc(r);
}

export const ALLOWED_IPC_CHANNELS = [
  "grain:status",
  "grain:rpc",
  "grain:daemon:start",
  "grain:daemon:stop",
  "grain:git:inspect",
  "grain:workspace:defaults",
  "grain:workspace:pick",
  "grain:cli:papers",
  "grain:cli:gh",
  "grain:cli:research",
] as const;

export type IpcChannel = (typeof ALLOWED_IPC_CHANNELS)[number];

export function isAllowedIpcChannel(ch: string): ch is IpcChannel {
  return (ALLOWED_IPC_CHANNELS as readonly string[]).includes(ch);
}

export type AppLayer = "rpc" | "bridge" | "desktop" | "ui";

export function canLayerDependOn(fromLayer: AppLayer, toLayer: AppLayer): boolean {
  if (fromLayer === "bridge" && toLayer === "rpc") return true;
  if (fromLayer === "desktop" && (toLayer === "rpc" || toLayer === "bridge")) return true;
  if (fromLayer === "ui" && toLayer === "rpc") return true;
  return false;
}

// --- Wire result types matching grain-cog-0009 (grain-rpc/0009) ---

export interface GrainVersionResult {
  version_serial: string;
  cli_target: string;
  protocol: string;
  crates: number;
  external_rust_deps: number;
  kv_cache_bytes: number;
  sgd_steps: number;
  simd_backend: string;
}

export interface GrainHealthResult {
  status: string;
  version_serial: string;
  protocol: string;
  kv_cache_bytes: number;
  sgd_steps: number;
}

export interface GrainVerifyAllResult {
  ok: boolean;
  passed: number;
  total: number;
  protocol: string;
  version_serial: string;
  kv_cache_bytes: number;
  sgd_steps: number;
  metrics: Record<string, number>;
}

export interface CodeLocation {
  path: string;
  line: number;
  score: number;
  symbol?: string;
  snippet?: string;
}

export interface AgentStepResult {
  ok: boolean;
  goal: string;
  code_locations: CodeLocation[];
  ctl_safe_goal_certified: boolean;
  kv_cache_bytes: number;
  sgd_steps: number;
  memory_hits_count: number;
  port_budget_remaining: number;
  sheaf_coherent: boolean;
  sheaf_dirichlet_energy: number;
  written_memory_id?: number;
}

export interface SweLocalizeResult {
  kv_cache_bytes: number;
  rounds_executed: number;
  locations: CodeLocation[];
}

export interface FockStatsResult {
  capacity: number;
  entries: number;
  kv_cache_bytes: number;
  total_queries: number;
  total_writes: number;
}

export interface PortStatsResult {
  kv_cache_bytes: number;
  queries: number;
  spent: number;
  remaining: number;
  total_budget: number;
  per_port_queries: Record<string, number>;
}

export interface WakeSleepResult {
  ok: boolean;
  wake1_attempts: number;
  wake2_attempts: number;
  strict_self_acceleration: boolean;
  evolved_macros_count: number;
  sleep1_concepts: number;
  sleep2_concepts: number;
  sgd_steps: number;
  kv_cache_bytes: number;
}

export interface PerceptBenchmarkResult {
  ok: boolean;
  grain_ppm_acc: number;
  sgd_ppm_acc: number;
  grain_wav_acc: number;
  ppm_speedup_vs_sgd: number;
  ppm_pruned_all_noise: boolean;
  wav_pruned_all_noise: boolean;
  sgd_steps: number;
  kv_cache_bytes: number;
}

export interface SheafMergeResult {
  ok: boolean;
  quorum_safe: boolean;
  zero_poison: boolean;
  exact_quarantine: boolean;
  rs_recovered: boolean;
  quarantined_nodes: number[];
  h0_global_section: string[];
  sgd_steps: number;
  kv_cache_bytes: number;
}

export interface CompilerSwapResult {
  ok: boolean;
  hot_swapped: boolean;
  bit_exact_verified: boolean;
  orig_cost: number;
  opt_cost: number;
  orig_muls: number;
  opt_muls: number;
  runtime_speedup: number;
  lean_certificate: string;
  sgd_steps: number;
  kv_cache_bytes: number;
}
