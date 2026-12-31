export const APP_VERSION_SERIAL = "grain-app-0017";
export const PROTOCOL_VERSION = "grain-rpc/0017";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface DynamicsSnapshot {
  patch_count: number;
  retrieval_hits: number;
  mean_entropy: number;
  max_norm_sq: number;
  h1_obstruction: number;
}

export interface HealthResult {
  status: string;
  version_serial: string;
  protocol: string;
  model: string | null;
  history_len: number;
}

export interface ChatSendResult {
  reply: ChatMessage;
  history_len: number;
  kv_cache_bytes?: number;
  dynamics?: DynamicsSnapshot;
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

export interface ChatHistoryResult {
  messages: ChatMessage[];
}

export interface RpcErrorBody {
  code: number;
  message: string;
}

export interface RpcRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params?: unknown;
}

export interface RpcResponse<T = unknown> {
  jsonrpc: "2.0";
  id: number | null;
  result?: T;
  error?: RpcErrorBody;
}
