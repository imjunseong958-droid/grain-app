import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { MessageBubble } from "./components/MessageBubble";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { useGrainStore } from "./store/useGrainStore";

const STARTERS = [
  {
    title: "Exact Calculus Verification",
    subtitle: "Symbolic derivative & math invariant check",
    prompt: "d/dx of f(x) = 4x^3 - 2x^2 + 7x - 1",
  },
  {
    title: "Live Metal Q4 GPU Bench",
    subtitle: "136-block Q4 stack & 1.07P atlas on Apple Silicon",
    prompt: "/metal",
  },
  {
    title: "Lean 4 E-Graph Auto-Proof",
    subtitle: "Synthesize algebraic proof tactics live",
    prompt: "/prove",
  },
  {
    title: "FM-Index Korean Knowledge",
    subtitle: "Index & retrieve verbatim facts with KV = 0 B",
    prompt: "/ingest 한국의 수도는 서울이며 한강이 도심을 가로질러 흐른다.",
  },
];

export function App() {
  const {
    status,
    metalStatus,
    lastMetalBench,
    last1PBench,
    threads,
    activeThreadId,
    messages,
    indexedDocs,
    busy,
    error,
    startDaemon,
    stopDaemon,
    runMetalBench,
    sendMessage,
    newThread,
    selectThread,
    ingestFact,
  } = useGrainStore();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 0 || busy) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, busy]);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const submitCurrent = () => {
    if (!input.trim() || busy) return;
    const next = input;
    setInput("");
    void sendMessage(next);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitCurrent();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitCurrent();
    }
  };

  return (
    <div className="flex h-screen bg-[#111116] text-zinc-100">
      <Sidebar
        open={sidebarOpen}
        threads={threads}
        activeThreadId={activeThreadId}
        indexedDocs={indexedDocs}
        metalStatus={metalStatus}
        lastMetalBench={lastMetalBench}
        last1PBench={last1PBench}
        busy={busy}
        onNewThread={() => void newThread()}
        onSelectThread={selectThread}
        onIngestFact={(t) => void ingestFact(t)}
        onRunMetalBench={() => void runMetalBench()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          status={status}
          metalStatus={metalStatus}
          sidebarOpen={sidebarOpen}
          busy={busy}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onStart={() => void startDaemon()}
          onStop={() => void stopDaemon()}
          onRunMetalBench={() => void runMetalBench()}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-500/25 bg-violet-500/15 text-lg font-bold text-violet-300 shadow-[0_0_24px_rgba(168,85,247,0.2)]">
                  ◆
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
                  How can GRAIN help you?
                </h1>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Unified 1.07P Native Cognitive Core · 0% Qwen · KV Cache 0 B · Apple Silicon Metal Q4
                </p>
                <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTERS.map((card) => (
                    <button
                      key={card.title}
                      type="button"
                      disabled={busy}
                      onClick={() => void sendMessage(card.prompt)}
                      className="group rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-left transition hover:border-violet-500/35 hover:bg-white/[0.04] disabled:opacity-40"
                    >
                      <div className="text-xs font-medium text-zinc-200 group-hover:text-violet-200">
                        {card.title}
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-500">{card.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <MessageBubble key={`${msg.role}-${idx}`} message={msg} />
              ))
            )}

            {busy ? (
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-violet-400" />
                <span>Computing on GRAIN Core…</span>
              </div>
            ) : null}

            {error ? (
              <div className="rounded-lg border border-red-500/30 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-300">
                {error}
              </div>
            ) : null}
            <div ref={endRef} />
          </div>
        </main>

        <div className="px-6 pb-5 pt-2">
          <form
            onSubmit={handleSubmit}
            className="mx-auto max-w-3xl rounded-2xl border border-white/[0.09] bg-[#18181f] p-2 shadow-xl focus-within:border-violet-500/45"
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message GRAIN… (⌘K · /metal · /prove · /ingest <fact>)"
              disabled={busy}
              className="w-full resize-none bg-transparent px-3 py-1.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none disabled:opacity-50"
            />
            <div className="flex items-center justify-between px-2 pt-1">
              <div className="flex items-center gap-1.5 text-[10px] text-zinc-500">
                <span className="rounded bg-white/[0.05] px-1.5 py-0.5">Enter to send</span>
                <span className="rounded bg-white/[0.05] px-1.5 py-0.5">Shift+Enter newline</span>
              </div>
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-violet-500 disabled:opacity-35"
              >
                Send ↑
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
