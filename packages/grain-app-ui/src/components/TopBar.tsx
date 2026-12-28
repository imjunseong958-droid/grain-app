import { Activity, Cpu, Play, RefreshCw, ShieldCheck, Square } from "lucide-react";
import { useGrainStore } from "../store/useGrainStore.ts";

export function TopBar() {
  const { status, loadingStatus, busy, refreshStatus, toggleDaemon, runVerifyAll } =
    useGrainStore();

  const online = status?.health?.status === "ok";
  const kvZero = (status?.health?.kv_cache_bytes ?? 0) === 0;
  const sgdZero = (status?.health?.sgd_steps ?? 0) === 0;

  return (
    <header className="drag-region flex h-12 shrink-0 items-center justify-between border-b border-zinc-800/80 bg-[#0d1017] pl-20 pr-4">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
            <Cpu className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            GRAIN-APP
          </span>
          <span className="rounded bg-zinc-800/90 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
            {status?.appVersion ?? "grain-app-0009"}
          </span>
          <span className="hidden rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] text-zinc-500 sm:inline">
            {status?.protocol ?? "grain-rpc/0009"}
          </span>
        </div>

        <div className="h-4 w-px bg-zinc-800" />

        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 ${
              online
                ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/30"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                online ? "bg-emerald-400" : "bg-rose-400"
              }`}
            />
            graind:{status?.transport ?? "offline"}
          </span>

          <span
            className={`rounded-full px-2 py-0.5 ${
              kvZero
                ? "bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/25"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            KV={status?.health?.kv_cache_bytes ?? 0}B
          </span>

          <span
            className={`rounded-full px-2 py-0.5 ${
              sgdZero
                ? "bg-violet-500/10 text-violet-300 ring-1 ring-violet-500/25"
                : "bg-amber-500/15 text-amber-300"
            }`}
          >
            SGD={status?.health?.sgd_steps ?? 0}
          </span>
        </div>
      </div>

      <div className="no-drag flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void toggleDaemon()}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
          title={status?.daemonRunning ? "Stop background graind daemon" : "Start background graind daemon"}
        >
          {status?.daemonRunning ? (
            <>
              <Square className="h-3 w-3 text-rose-400" />
              Stop Daemon
            </>
          ) : (
            <>
              <Play className="h-3 w-3 text-emerald-400" />
              Start Daemon
            </>
          )}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runVerifyAll()}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600/90 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Verify 45/45
        </button>

        <button
          type="button"
          disabled={loadingStatus}
          onClick={() => void refreshStatus()}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:text-zinc-200"
          title="Refresh graind status"
        >
          {loadingStatus ? (
            <Activity className="h-3.5 w-3.5 animate-pulse text-emerald-400" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </header>
  );
}
