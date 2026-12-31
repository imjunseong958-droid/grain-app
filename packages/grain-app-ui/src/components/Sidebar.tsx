import { type FormEvent, useState } from "react";
import type { ChatThread } from "../store/useGrainStore";
import type { MetalInferQ4Result, MetalQuery1PResult, MetalStatusResult } from "../types/grain";

interface SidebarProps {
  open: boolean;
  threads: ChatThread[];
  activeThreadId: string;
  indexedDocs: number;
  metalStatus: MetalStatusResult | null;
  lastMetalBench: MetalInferQ4Result | null;
  last1PBench: MetalQuery1PResult | null;
  busy: boolean;
  onNewThread: () => void;
  onSelectThread: (id: string) => void;
  onIngestFact: (text: string) => void;
  onRunMetalBench: () => void;
}

export function Sidebar({
  open,
  threads,
  activeThreadId,
  indexedDocs,
  metalStatus,
  lastMetalBench,
  last1PBench,
  busy,
  onNewThread,
  onSelectThread,
  onIngestFact,
  onRunMetalBench,
}: SidebarProps) {
  const [filter, setFilter] = useState("");
  const [factInput, setFactInput] = useState("");

  if (!open) return null;

  const visibleThreads = threads.filter((t) =>
    t.title.toLowerCase().includes(filter.trim().toLowerCase()),
  );

  const handleIngest = (e: FormEvent) => {
    e.preventDefault();
    if (!factInput.trim() || busy) return;
    const text = factInput;
    setFactInput("");
    onIngestFact(text);
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-white/[0.06] bg-[#0d0d11] text-zinc-200">
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/20 text-xs font-bold text-violet-300">
            ◆
          </span>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">GRAIN</span>
          <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
            1.07P
          </span>
        </div>
      </div>

      <div className="px-3 pb-2">
        <button
          type="button"
          onClick={onNewThread}
          disabled={busy}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600/90 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-violet-500 disabled:opacity-40"
        >
          <span>+</span>
          <span>New Chat</span>
        </button>
      </div>

      <div className="px-3 pb-2">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search threads..."
          className="w-full rounded-md border border-white/[0.06] bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-violet-500/50 focus:outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-1">
        <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          Threads
        </div>
        <div className="flex flex-col gap-0.5">
          {visibleThreads.map((t) => {
            const active = t.id === activeThreadId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectThread(t.id)}
                className={`truncate rounded-md px-2.5 py-2 text-left text-xs transition ${
                  active
                    ? "bg-white/[0.08] font-medium text-zinc-100"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                }`}
              >
                {t.title}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleIngest} className="border-t border-white/[0.06] p-3">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
          <span>FM-Index Live Search</span>
          <span className="text-violet-400">{indexedDocs} docs</span>
        </div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={factInput}
            onChange={(e) => setFactInput(e.target.value)}
            placeholder="Index fact..."
            disabled={busy}
            className="min-w-0 flex-1 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-xs text-zinc-200 placeholder-zinc-500 focus:border-violet-500/50 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !factInput.trim()}
            className="rounded-md bg-white/[0.08] px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/[0.14] disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </form>

      <div className="border-t border-white/[0.06] p-3">
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-zinc-300">
              {metalStatus?.available ? `⚡ ${metalStatus.device ?? "Metal Q4"}` : "CPU Native"}
            </span>
            <button
              type="button"
              onClick={onRunMetalBench}
              disabled={busy}
              className="text-[10px] font-medium text-violet-400 hover:text-violet-300 disabled:opacity-40"
            >
              Bench
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-zinc-500">
            <span>{lastMetalBench ? `${lastMetalBench.tok_per_s.toFixed(0)} tok/s` : "KV Cache 0 B"}</span>
            <span>{last1PBench ? `1P ${last1PBench.us_per_query.toFixed(1)} µs` : "0% Qwen"}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
