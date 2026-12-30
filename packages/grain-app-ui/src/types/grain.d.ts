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

export interface DaemonStatus {
  running: boolean;
  socketPath: string;
  graindBin: string | null;
  health: HealthResult | null;
}

export interface ChatSendResult {
  reply: ChatMessage;
  history_len: number;
}

export interface ChatHistoryResult {
  messages: ChatMessage[];
}

export interface GrainDesktopApi {
  status(): Promise<DaemonStatus>;
  startDaemon(): Promise<DaemonStatus>;
  stopDaemon(): Promise<DaemonStatus>;
  sendMessage(message: string): Promise<ChatSendResult>;
  getHistory(): Promise<ChatHistoryResult>;
  resetChat(): Promise<{ reset: boolean }>;
  searchIngest(id: string, text: string): Promise<{ doc_count: number; corpus_bytes: number }>;
}

declare global {
  interface Window {
    grain?: GrainDesktopApi;
  }
}
