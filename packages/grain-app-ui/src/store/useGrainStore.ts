import { useCallback, useEffect, useState } from "react";
import type { ChatMessage, DaemonStatus } from "../types/grain";

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

function makeThread(title = "New Chat"): ChatThread {
  return {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    messages: [],
    updatedAt: Date.now(),
  };
}

export function useGrainStore() {
  const [status, setStatus] = useState<DaemonStatus | null>(null);
  const [threads, setThreads] = useState<ChatThread[]>(() => [makeThread()]);
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0]?.id ?? "");
  const [indexedDocs, setIndexedDocs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? makeThread();
  const messages = activeThread.messages;

  const updateActiveMessages = useCallback(
    (updater: (prev: ChatMessage[]) => ChatMessage[], maybeTitle?: string) => {
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== activeThread.id) return t;
          const nextMsgs = updater(t.messages);
          const nextTitle =
            maybeTitle && t.title === "New Chat"
              ? maybeTitle.slice(0, 36) + (maybeTitle.length > 36 ? "…" : "")
              : t.title;
          return { ...t, title: nextTitle, messages: nextMsgs, updatedAt: Date.now() };
        }),
      );
    },
    [activeThread.id],
  );

  const refresh = useCallback(async () => {
    if (!window.grain) return;
    try {
      const next = await window.grain.status();
      setStatus(next);
      if (next.running) {
        const hist = await window.grain.getHistory();
        if (hist.messages.length > 0) {
          updateActiveMessages(() => hist.messages);
        }
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [updateActiveMessages]);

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

  const ingestFact = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !window.grain) return;
    setBusy(true);
    try {
      const res = await window.grain.searchIngest(`note-${Date.now()}`, trimmed);
      setIndexedDocs(res.doc_count);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const newThread = useCallback(async () => {
    const fresh = makeThread();
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
    if (window.grain) {
      try {
        await window.grain.resetChat();
      } catch {
        // Ignore if daemon not running
      }
    }
    setError(null);
  }, []);

  const selectThread = useCallback((id: string) => {
    setActiveThreadId(id);
  }, []);

  const resetChat = useCallback(async () => {
    if (window.grain) {
      setBusy(true);
      try {
        await window.grain.resetChat();
        updateActiveMessages(() => []);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    } else {
      updateActiveMessages(() => []);
    }
  }, [updateActiveMessages]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !window.grain) return;

      if (trimmed === "/new" || trimmed === "/reset") {
        await resetChat();
        return;
      }
      if (trimmed.startsWith("/ingest ")) {
        const body = trimmed.slice("/ingest ".length).trim();
        if (body) {
          await ingestFact(body);
          updateActiveMessages(
            (prev) => [
              ...prev,
              { role: "user", content: trimmed },
              {
                role: "assistant",
                content: `Saved to memory: "${body}"`,
              },
            ],
            body,
          );
        }
        return;
      }

      setBusy(true);
      updateActiveMessages((prev) => [...prev, { role: "user", content: trimmed }], trimmed);
      try {
        const res = await window.grain.sendMessage(trimmed);
        updateActiveMessages((prev) => [...prev, { ...res.reply }]);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    },
    [ingestFact, resetChat, updateActiveMessages],
  );

  return {
    status,
    threads,
    activeThreadId,
    messages,
    indexedDocs,
    busy,
    error,
    refresh,
    startDaemon,
    stopDaemon,
    sendMessage,
    newThread,
    selectThread,
    resetChat,
    ingestFact,
  };
}
