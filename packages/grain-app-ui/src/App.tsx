import { type FormEvent, useState } from "react";
import { TopBar } from "./components/TopBar";
import { useGrainStore } from "./store/useGrainStore";

export function App() {
  const {
    status,
    messages,
    busy,
    error,
    startDaemon,
    stopDaemon,
    sendMessage,
    resetChat,
    ingestFact,
  } = useGrainStore();
  const [input, setInput] = useState("");
  const [factInput, setFactInput] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || busy) return;
    const next = input;
    setInput("");
    void sendMessage(next);
  };

  const handleIngest = (e: FormEvent) => {
    e.preventDefault();
    if (!factInput.trim() || busy) return;
    const next = factInput;
    setFactInput("");
    void ingestFact(next);
  };

  return (
    <div className="flex h-screen flex-col bg-zinc-950 text-zinc-100">
      <TopBar
        status={status}
        busy={busy}
        onStart={() => void startDaemon()}
        onStop={() => void stopDaemon()}
        onReset={() => void resetChat()}
      />

      <form
        onSubmit={handleIngest}
        className="border-b border-zinc-900 bg-zinc-950/80 px-6 py-2"
      >
        <div className="mx-auto flex max-w-3xl gap-2">
          <input
            type="text"
            value={factInput}
            onChange={(e) => setFactInput(e.target.value)}
            placeholder="Index a fact into GRAIN FM-Index search engine..."
            disabled={busy}
            className="flex-1 rounded border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={busy || !factInput.trim()}
            className="rounded border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-40"
          >
            Index Fact
          </button>
        </div>
      </form>

      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.length === 0 ? (
            <div className="py-24 text-center text-sm text-zinc-500">
              Start a conversation with GRAIN.
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={`${msg.role}-${idx}`}
                className={`rounded-lg px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "ml-auto max-w-[80%] bg-zinc-800 text-zinc-100"
                    : "mr-auto max-w-[85%] border border-zinc-800 bg-zinc-900 text-zinc-200"
                }`}
              >
                <div className="mb-1 text-[11px] uppercase tracking-wider text-zinc-500">
                  {msg.role}
                </div>
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            ))
          )}
          {error ? (
            <div className="rounded border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          ) : null}
        </div>
      </main>

      <form
        onSubmit={handleSubmit}
        className="border-t border-zinc-800 bg-zinc-950 px-6 py-4"
      >
        <div className="mx-auto flex max-w-3xl gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message GRAIN..."
            disabled={busy}
            className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-zinc-600 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white disabled:opacity-40"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
