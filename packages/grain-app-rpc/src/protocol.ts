export const APP_VERSION_SERIAL = "grain-app-0017";
export const PROTOCOL_VERSION = "grain-rpc/0017";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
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
