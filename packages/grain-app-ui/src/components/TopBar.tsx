import type { DaemonStatus } from "../types/grain";

interface TopBarProps {
  status: DaemonStatus | null;
  busy: boolean;
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
}

export function TopBar({ status, busy, onStart, onStop, onReset }: TopBarProps) {
  const running = status?.running ?? false;
  const model = status?.health?.model ?? "no model loaded";

  return (
    <header className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-5 py-3">
      <div className="flex items-center gap-3">
        <span
          className={`h-2.5 w-2.5 rounded-full ${running ? "bg-emerald-400" : "bg-zinc-600"}`}
        />
        <span className="text-sm font-semibold tracking-wide text-zinc-100">GRAIN</span>
        <span className="text-xs text-zinc-400">{model}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onReset}
          className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
        >
          New Chat
        </button>
        {running ? (
          <button
            type="button"
            disabled={busy}
            onClick={onStop}
            className="rounded border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800 disabled:opacity-50"
          >
            Stop Daemon
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onStart}
            className="rounded bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            Start Daemon
          </button>
        )}
      </div>
    </header>
  );
}
