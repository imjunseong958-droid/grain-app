import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { MessageBubble } from "./components/MessageBubble";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { useGrainStore } from "./store/useGrainStore";

const STARTERS = [
  {
    title: "Write a Story",
    subtitle: "Continue a narrative from a short prompt",
    prompt: "One day, a little girl named Lily ",
  },
  {
    title: "Save to Memory",
    subtitle: "Store a note or fact for instant retrieval",
    prompt: "/ingest 한국의 수도는 서울이며 한강이 도심을 가로질러 흐른다.",
  },
  {
    title: "Draft Code",
    subtitle: "Generate or sketch a function",
    prompt: "Write a concise Rust function that computes Fibonacci numbers iteratively.",
  },
  {
    title: "Explain a Concept",
    subtitle: "Break down an idea clearly and concisely",
    prompt: "Explain why orthogonal transformations preserve vector norms in plain terms.",
  },
];

export function App() {
  const {
    status,
    threads,
    activeThreadId,
    messages,
    indexedDocs,
    busy,
    error,
    startDaemon,
    stopDaemon,
    sendMessage,
    newThread,
    selectThread,
    ingestFact,
  } = useGrainStore();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [input, setInput] = useState("");
  const [thinkingSecs, setThinkingSecs] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!busy) {
      setThinkingSecs(0);
      return;
    }
    const t0 = Date.now();
    const id = window.setInterval(() => {
      setThinkingSecs((Date.now() - t0) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [busy]);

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
        running={status?.running ?? false}
        threads={threads}
        activeThreadId={activeThreadId}
        indexedDocs={indexedDocs}
        busy={busy}
        onNewThread={() => void newThread()}
        onSelectThread={selectThread}
        onIngestFact={(t) => void ingestFact(t)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          status={status}
          sidebarOpen={sidebarOpen}
          busy={busy}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onStart={() => void startDaemon()}
          onStop={() => void stopDaemon()}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6">
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-500/25 bg-violet-500/15 text-lg font-bold text-violet-300 shadow-[0_0_24px_rgba(168,85,247,0.2)]">
                  ◆
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
                  How can I help you today?
                </h1>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Local cognitive core with instant memory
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
              <div className="flex items-center gap-2.5 pl-10 text-xs text-zinc-400">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400 [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400 [animation-delay:300ms]" />
                </span>
                <span>Thinking…</span>
                <span className="text-[11px] text-zinc-500">({thinkingSecs.toFixed(1)}s)</span>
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
              placeholder="Message GRAIN… (⌘K · /ingest <note> · /new)"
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
