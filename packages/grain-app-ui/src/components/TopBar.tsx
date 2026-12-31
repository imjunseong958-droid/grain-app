import type { DaemonStatus, MetalStatusResult } from "../types/grain";

interface TopBarProps {
  status: DaemonStatus | null;
  metalStatus: MetalStatusResult | null;
  sidebarOpen: boolean;
  busy: boolean;
  onToggleSidebar: () => void;
  onStart: () => void;
  onStop: () => void;
  onRunMetalBench: () => void;
}

export function TopBar({
  status,
  metalStatus,
  sidebarOpen,
  busy,
  onToggleSidebar,
  onStart,
  onStop,
  onRunMetalBench,
}: TopBarProps) {
  const running = status?.running ?? false;
  const model = status?.health?.model ?? "grain-0048 (offline)";

  return (
    <header className="drag-region flex h-12 shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#111116]/90 px-4 backdrop-blur">
      <div className="no-drag flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          className="rounded-md px-2 py-1 text-xs text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-100"
        >
          ☰
        </button>
        <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 py-1">
          <span
            className={`h-2 w-2 rounded-full ${running ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" : "bg-zinc-600"}`}
          />
          <span className="text-xs font-medium text-zinc-200">{model}</span>
          <span className="text-[10px] text-zinc-500">KV 0 B</span>
        </div>
      </div>

      <div className="no-drag flex items-center gap-2">
        {metalStatus?.available ? (
          <button
            type="button"
            disabled={busy}
            onClick={onRunMetalBench}
            className="rounded-md border border-violet-500/25 bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-300 transition hover:bg-violet-500/20 disabled:opacity-40"
          >
            ⚡ Metal Q4
          </button>
        ) : null}
        {running ? (
          <button
            type="button"
            disabled={busy}
            onClick={onStop}
            className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-zinc-300 transition hover:bg-white/[0.08] disabled:opacity-40"
          >
            Stop
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onStart}
            className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-emerald-500 disabled:opacity-40"
          >
            Start Daemon
          </button>
        )}
      </div>
    </header>
  );
}
