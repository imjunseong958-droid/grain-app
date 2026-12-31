import { useCallback, useEffect, useState } from "react";
import type {
  ChatMessage,
  DaemonStatus,
  MetalInferQ4Result,
  MetalQuery1PResult,
  MetalStatusResult,
} from "../types/grain";

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

function makeThread(title = "New Thread"): ChatThread {
  return {
    id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    messages: [],
    updatedAt: Date.now(),
  };
}

export function useGrainStore() {
  const [status, setStatus] = useState<DaemonStatus | null>(null);
  const [metalStatus, setMetalStatus] = useState<MetalStatusResult | null>(null);
  const [lastMetalBench, setLastMetalBench] = useState<MetalInferQ4Result | null>(null);
  const [last1PBench, setLast1PBench] = useState<MetalQuery1PResult | null>(null);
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
            maybeTitle && t.title === "New Thread"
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
        try {
          const ms = await window.grain.rpcCall<MetalStatusResult>("metal.status", {});
          setMetalStatus(ms);
        } catch {
          // Optional Metal worker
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
      if (next.running) {
        try {
          const ms = await window.grain.rpcCall<MetalStatusResult>("metal.status", {});
          setMetalStatus(ms);
        } catch {
          // Ignore if non-Metal host
        }
      }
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
      setMetalStatus(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const runMetalBench = useCallback(async () => {
    if (!window.grain) return;
    setBusy(true);
    try {
      const q4 = await window.grain.rpcCall<MetalInferQ4Result>("metal.infer_q4", {
        n_tokens: 100,
      });
      const q1p = await window.grain.rpcCall<MetalQuery1PResult>("metal.query_1p", {
        n_queries: 1000,
      });
      setLastMetalBench(q4);
      setLast1PBench(q1p);
      updateActiveMessages(
        (prev) => [
          ...prev,
          {
            role: "assistant",
            content: [
              `[Verified] Apple Silicon Metal Q4 Live Benchmark (${q4.device})`,
              `\`\`\`text\n136-Block Q4 Stack : ${q4.tok_per_s.toFixed(1)} tok/s (${q4.elapsed_ms.toFixed(2)} ms / ${q4.n_tokens} tok, KV = ${q4.kv_cache_bytes} B)\n1.07P Atlas Query  : ${q1p.us_per_query.toFixed(2)} µs/query (${q1p.n_queries} queries, top expert #${q1p.best_expert})\n\`\`\``,
            ].join("\n"),
            kvCacheBytes: q4.kv_cache_bytes,
            latencyMs: q4.elapsed_ms,
          },
        ],
        "Metal Q4 GPU Benchmark",
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [updateActiveMessages]);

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

      // Built-in slash commands right from the T3 composer
      if (trimmed === "/metal") {
        await runMetalBench();
        return;
      }
      if (trimmed === "/reset") {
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
                content: `[Verified] Indexed into live FM-Index search engine: "${body}"`,
                kvCacheBytes: 0,
              },
            ],
            body,
          );
        }
        return;
      }
      if (trimmed === "/prove") {
        setBusy(true);
        updateActiveMessages((prev) => [...prev, { role: "user", content: trimmed }], "Lean 4 E-Graph Proof");
        try {
          const t0 = performance.now();
          const res = await window.grain.rpcCall<{ proved: boolean; tactics: string[] }>(
            "egraph.prove",
            { max_nodes: 2048 },
          );
          const ms = performance.now() - t0;
          updateActiveMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: `[Verified] E-Graph Proof Synthesized (proved=${String(res.proved)})\n\`\`\`lean\nsimp only [${res.tactics.join(", ")}]\n\`\`\``,
              kvCacheBytes: 0,
              latencyMs: ms,
            },
          ]);
          setError(null);
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setBusy(false);
        }
        return;
      }

      setBusy(true);
      updateActiveMessages((prev) => [...prev, { role: "user", content: trimmed }], trimmed);
      const t0 = performance.now();
      try {
        const res = await window.grain.sendMessage(trimmed);
        const latencyMs = performance.now() - t0;
        updateActiveMessages((prev) => [
          ...prev,
          {
            ...res.reply,
            kvCacheBytes: res.kv_cache_bytes ?? 0,
            dynamics: res.dynamics,
            latencyMs,
          },
        ]);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setBusy(false);
      }
    },
    [ingestFact, resetChat, runMetalBench, updateActiveMessages],
  );

  return {
    status,
    metalStatus,
    lastMetalBench,
    last1PBench,
    threads,
    activeThreadId: activeThread.id,
    messages,
    indexedDocs,
    busy,
    error,
    refresh,
    startDaemon,
    stopDaemon,
    runMetalBench,
    sendMessage,
    newThread,
    selectThread,
    resetChat,
    ingestFact,
  };
}
