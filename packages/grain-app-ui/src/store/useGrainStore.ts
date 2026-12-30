import { useCallback, useEffect, useState } from "react";
import type { ChatMessage, DaemonStatus } from "../types/grain";

export function useGrainStore() {
  const [status, setStatus] = useState<DaemonStatus | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!window.grain) return;
    try {
      const next = await window.grain.status();
      setStatus(next);
      if (next.running) {
        const hist = await window.grain.getHistory();
        setMessages(hist.messages);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const startDaemon = useCallback(async () => {
    if (!window.grain) return;
    setBusy(true);
    try {
      const next = await window.grain.startDaemon();
      setStatus(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const stopDaemon = useCallback(async () => {
    if (!window.grain) return;
    setBusy(true);
    try {
      const next = await window.grain.stopDaemon();
      setStatus(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !window.grain) return;
    setBusy(true);
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    try {
      const res = await window.grain.sendMessage(trimmed);
      setMessages((prev) => [...prev, res.reply]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const resetChat = useCallback(async () => {
    if (!window.grain) return;
    setBusy(true);
    try {
      await window.grain.resetChat();
      setMessages([]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const ingestFact = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !window.grain) return;
    setBusy(true);
    try {
      await window.grain.searchIngest(`note-${Date.now()}`, trimmed);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  return {
    status,
    messages,
    busy,
    error,
    refresh,
    startDaemon,
    stopDaemon,
    sendMessage,
    resetChat,
    ingestFact,
  };
}
