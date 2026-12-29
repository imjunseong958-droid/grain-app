import {
  ALLOWED_GH_ACTIONS,
  ALLOWED_PAPER_SOURCES,
  ALLOWED_VERIFIER_KINDS,
  PROTOCOL_VERSION,
} from "@grain/app-rpc/protocol";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { useGrainStore } from "../store/useGrainStore.ts";
import type { ComposerMode, TimelineEntry } from "../types/grain.d.ts";

const MODES: Array<{ id: ComposerMode; label: string; placeholder: string }> = [
  {
    id: "research.plan",
    label: "Research Plan",
    placeholder: "Ask a research topic or goal (e.g. Zero-SGD Path B audio ASR / PDF layout)...",
  },
  {
    id: "research.run",
    label: "Research Loop",
    placeholder: "Run autonomous multi-round paper fetch + graind verification loop for goal...",
  },
  {
    id: "papers.search",
    label: "Papers",
    placeholder: "Search arXiv, OpenAlex, Europe PMC & Semantic Scholar (e.g. wavelet scattering)...",
  },
  {
    id: "gh.tool",
    label: "GitHub",
    placeholder: "Optional query or owner/repo for selected GitHub action...",
  },
  {
    id: "agent.step",
    label: "Agent Step",
    placeholder: "Goal for zero-SGD/zero-KV agent step (e.g. localize FockRetrievalStore)",
  },
  {
    id: "swe.localize",
    label: "SWE Localize",
    placeholder: "Symbol or query to localize in active workspace...",
  },
  {
    id: "prover.verify_lean",
    label: "Lean 4 Prover",
    placeholder: "theorem grain_ok : 2 + 2 = 4 := rfl",
  },
  {
    id: "verifier.run",
    label: "Verifier",
    placeholder: "Select verifier kind below and click Run",
  },
  {
    id: "multimodal.step",
    label: "Multimodal",
    placeholder: "Text prompt for Audio+Vision+Lang+TAP-LLB+Sheaf fusion...",
  },
  {
    id: "rsi.certify",
    label: "RSI Certify",
    placeholder: "Optional Lean 4 proof snippet (previous passed = 34)",
  },
  {
    id: "raw",
    label: "Raw RPC",
    placeholder: 'method {"param": "value"}  e.g. pcwc.compile {"op":"chebyshev_t4"}',
  },
];

function ResultCard({ entry }: { entry: TimelineEntry }) {
  const [showRaw, setShowRaw] = useState(false);
  const res = (entry.result ?? {}) as Record<string, unknown>;
  const locations = (res.code_locations ?? res.locations) as
    | Array<{ path: string; line: number; score: number; symbol?: string; snippet?: string }>
    | undefined;

  return (
    <div className="rounded-lg border border-zinc-800/90 bg-[#0e121a] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {entry.ok ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          ) : (
            <XCircle className="h-4 w-4 text-rose-400" />
          )}
          <span className="font-mono text-xs font-semibold text-zinc-100">
            {entry.method}
          </span>
          <span className="font-mono text-[11px] text-zinc-500">
            {entry.durationMs}ms · {entry.timestamp}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowRaw((v) => !v)}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        >
          {showRaw ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
          JSON
        </button>
      </div>

      {entry.error ? (
        <pre className="mt-2 overflow-x-auto rounded bg-rose-950/40 p-2 font-mono text-xs text-rose-300">
          {entry.error}
        </pre>
      ) : null}

      {locations && locations.length > 0 ? (
        <div className="mt-2.5 flex flex-col gap-1.5">
          {locations.map((loc, idx) => (
            <div
              key={`${loc.path}:${loc.line}:${idx}`}
              className="rounded border border-zinc-800/80 bg-zinc-950/70 px-2.5 py-1.5"
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="flex items-center gap-1.5 text-emerald-300">
                  <Code2 className="h-3 w-3" />
                  {loc.path}:{loc.line}
                  {loc.symbol ? (
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-200">
                      {loc.symbol}
                    </span>
                  ) : null}
                </span>
                <span className="text-zinc-500">score {loc.score.toFixed(2)}</span>
              </div>
              {loc.snippet ? (
                <div className="mt-1 truncate font-mono text-[11px] text-zinc-400">
                  {loc.snippet}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {typeof res.passed === "number" && typeof res.total === "number" ? (
        <div className="mt-2 flex items-center gap-3 font-mono text-xs text-emerald-300">
          <span>
            Verified {res.passed}/{res.total} engines
          </span>
          <span className="text-zinc-500">KV={String(res.kv_cache_bytes ?? 0)}B</span>
          <span className="text-zinc-500">SGD={String(res.sgd_steps ?? 0)}</span>
        </div>
      ) : null}

      {(showRaw || (!locations?.length && typeof res.passed !== "number" && !entry.error)) ? (
        <pre className="mt-2.5 max-h-64 overflow-auto rounded bg-zinc-950/90 p-2.5 font-mono text-[11px] leading-relaxed text-zinc-300">
          {JSON.stringify(entry.result, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}

export function Timeline() {
  const { activeWorkspace, mode, busy, timeline, setMode, runRpc, runTool, clearTimeline } =
    useGrainStore();
  const [input, setInput] = useState("");
  const [verifierKind, setVerifierKind] = useState<string>(ALLOWED_VERIFIER_KINDS[0]);
  const [paperSource, setPaperSource] = useState<string>(ALLOWED_PAPER_SOURCES[0]);
  const [ghAction, setGhAction] = useState<string>(ALLOWED_GH_ACTIONS[1]);

  const activeMeta = MODES.find((m) => m.id === mode) ?? MODES[0];

  const handleSubmit = async () => {
    if (busy) return;
    const trimmed = input.trim();

    if (mode === "research.plan") {
      if (!trimmed) return;
      await runRpc("research.plan", {
        goal: trimmed,
        ...(activeWorkspace ? { root: activeWorkspace } : {}),
      });
    } else if (mode === "research.run") {
      if (!trimmed || !window.grain) return;
      await runTool(
        "cli.research.run",
        { goal: trimmed, source: paperSource, rounds: 2, root: activeWorkspace },
        () =>
          window.grain!.runResearch({
            goal: trimmed,
            source: paperSource,
            rounds: 2,
            ...(activeWorkspace ? { root: activeWorkspace } : {}),
          }),
      );
    } else if (mode === "papers.search") {
      if (!trimmed || !window.grain) return;
      await runTool("cli.papers.search", { query: trimmed, source: paperSource, max: 3 }, () =>
        window.grain!.searchPapers({ query: trimmed, source: paperSource, max: 3 }),
      );
    } else if (mode === "gh.tool") {
      if (!window.grain) return;
      const isSearch = ghAction === "search-repos" || ghAction === "search-code";
      const opts = {
        action: ghAction,
        ...(isSearch ? { query: trimmed } : trimmed ? { repo: trimmed } : {}),
      };
      await runTool(`cli.gh.${ghAction}`, opts, () => window.grain!.runGh(opts));
    } else if (mode === "agent.step") {
      if (!trimmed) return;
      await runRpc("agent.step", {
        goal: trimmed,
        ...(activeWorkspace ? { root: activeWorkspace } : {}),
      });
    } else if (mode === "swe.localize") {
      if (!trimmed || !activeWorkspace) return;
      await runRpc("swe.localize", { root: activeWorkspace, query: trimmed });
    } else if (mode === "prover.verify_lean") {
      const code = trimmed || "theorem grain_ok : 2 + 2 = 4 := rfl";
      await runRpc("prover.verify_lean", { code });
    } else if (mode === "verifier.run") {
      await runRpc("verifier.run", {
        kind: verifierKind,
        cwd: activeWorkspace || ".",
      });
    } else if (mode === "multimodal.step") {
      await runRpc("multimodal.step", {
        text: trimmed || "zero-kv multimodal fusion",
        audio_freq_hz: 137.4285,
      });
    } else if (mode === "rsi.certify") {
      await runRpc("rsi.certify", {
        prev_passed: 34,
        ...(trimmed ? { lean_code: trimmed } : {}),
      });
    } else if (mode === "raw") {
      if (!trimmed) return;
      const firstSpace = trimmed.indexOf(" ");
      const method = firstSpace === -1 ? trimmed : trimmed.slice(0, firstSpace);
      const jsonPart = firstSpace === -1 ? "{}" : trimmed.slice(firstSpace + 1).trim();
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(jsonPart || "{}") as Record<string, unknown>;
      } catch {
        parsed = {};
      }
      await runRpc(method, parsed);
    }

    if (mode !== "prover.verify_lean" && mode !== "verifier.run") {
      setInput("");
    }
  };

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[#090b10]">
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-2">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className="font-medium text-zinc-200">Execution Thread</span>
          {activeWorkspace ? (
            <span className="truncate font-mono text-[11px] text-zinc-500">
              {activeWorkspace}
            </span>
          ) : null}
        </div>
        {timeline.length > 0 ? (
          <button
            type="button"
            onClick={clearTimeline}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
        ) : null}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {timeline.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="rounded-xl border border-zinc-800/80 bg-[#0d1017] px-6 py-5">
              <div className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                {PROTOCOL_VERSION} · Zero-SGD · Zero-KV
              </div>
              <p className="mt-2 max-w-md text-sm text-zinc-400">
                Run a <span className="text-zinc-200">Research Plan / Loop</span>, search{" "}
                <span className="text-zinc-200">Papers</span> (arXiv · OpenAlex · EPMC · S2), or
                use <span className="text-zinc-200">GitHub</span> &{" "}
                <span className="text-zinc-200">Lean 4 Prover</span> directly against{" "}
                <code className="text-emerald-300">graind</code>.
              </p>
            </div>
          </div>
        ) : (
          timeline.map((entry) => <ResultCard key={entry.id} entry={entry} />)
        )}
      </div>

      <div className="border-t border-zinc-800/80 bg-[#0c0f16] p-3">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                mode === m.id
                  ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
                  : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              {m.label}
            </button>
          ))}

          {mode === "verifier.run" ? (
            <select
              value={verifierKind}
              onChange={(e) => setVerifierKind(e.target.value)}
              className="ml-auto rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-[11px] text-zinc-200"
            >
              {ALLOWED_VERIFIER_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          ) : null}

          {mode === "papers.search" || mode === "research.run" ? (
            <select
              value={paperSource}
              onChange={(e) => setPaperSource(e.target.value)}
              className="ml-auto rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-[11px] text-zinc-200"
            >
              {ALLOWED_PAPER_SOURCES.map((s) => (
                <option key={s} value={s}>
                  source: {s}
                </option>
              ))}
            </select>
          ) : null}

          {mode === "gh.tool" ? (
            <select
              value={ghAction}
              onChange={(e) => setGhAction(e.target.value)}
              className="ml-auto rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-[11px] text-zinc-200"
            >
              {ALLOWED_GH_ACTIONS.map((a) => (
                <option key={a} value={a}>
                  gh: {a}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder={activeMeta.placeholder}
            className="flex-1 resize-none rounded-lg border border-zinc-800 bg-[#090b10] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-500 focus:border-emerald-500/60 focus:outline-none"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSubmit()}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Run
          </button>
        </div>
      </div>
    </main>
  );
}
