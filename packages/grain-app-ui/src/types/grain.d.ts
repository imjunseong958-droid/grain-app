export interface DynamicsSnapshot {
  patch_count: number;
  retrieval_hits: number;
  mean_entropy: number;
  max_norm_sq: number;
  h1_obstruction: number;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
  kvCacheBytes?: number;
  dynamics?: DynamicsSnapshot;
  latencyMs?: number;
}

export interface HealthResult {
  status: string;
  version_serial: string;
  protocol: string;
  model: string | null;
  history_len: number;
}

export interface DaemonStatus {
  running: boolean;
  socketPath: string;
  graindBin: string | null;
  health: HealthResult | null;
}

export interface ChatSendResult {
  reply: ChatMessage;
  history_len: number;
  kv_cache_bytes?: number;
  dynamics?: DynamicsSnapshot;
}

export interface ChatHistoryResult {
  messages: ChatMessage[];
}

export interface MetalStatusResult {
  available: boolean;
  resident: boolean;
  device?: string;
  binary_path?: string;
}

export interface MetalInferQ4Result {
  device: string;
  n_tokens: number;
  elapsed_ms: number;
  tok_per_s: number;
  kv_cache_bytes: number;
  checksum?: number | null;
}

export interface MetalQuery1PResult {
  device: string;
  n_queries: number;
  us_per_query: number;
  best_expert: number;
}

export interface GrainDesktopApi {
  status(): Promise<DaemonStatus>;
  startDaemon(): Promise<DaemonStatus>;
  stopDaemon(): Promise<DaemonStatus>;
  sendMessage(message: string): Promise<ChatSendResult>;
  getHistory(): Promise<ChatHistoryResult>;
  resetChat(): Promise<{ reset: boolean }>;
  searchIngest(id: string, text: string): Promise<{ doc_count: number; corpus_bytes: number }>;
  rpcCall<T = unknown>(method: string, params?: unknown): Promise<T>;
}

declare global {
  interface Window {
    grain?: GrainDesktopApi;
  }
}
