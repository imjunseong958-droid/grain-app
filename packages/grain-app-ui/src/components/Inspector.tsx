import { Cpu, Database, GitBranch, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { type InspectorTab, useGrainStore } from "../store/useGrainStore.ts";

const TABS: Array<{ id: InspectorTab; label: string; icon: typeof Cpu }> = [
  { id: "engine", label: "Engine", icon: Cpu },
  { id: "fock", label: "Fock", icon: Database },
  { id: "site", label: "Site", icon: Search },
  { id: "git", label: "Git", icon: GitBranch },
];

export function Inspector() {
  const {
    status,
    activeWorkspace,
    verifyResult,
    gitSnapshot,
    inspectorTab,
    busy,
    setInspectorTab,
    runRpc,
    refreshGit,
  } = useGrainStore();

  const [fockKey, setFockKey] = useState("");
  const [fockVal, setFockVal] = useState("");
  const [fockQuery, setFockQuery] = useState("");
  const [siteQuery, setSiteQuery] = useState("");

  return (
    <aside className="flex w-88 shrink-0 flex-col border-l border-zinc-800/80 bg-[#0b0e14]">
      <div className="flex border-b border-zinc-800/80">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = inspectorTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setInspectorTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition ${
                active
                  ? "border-b-2 border-emerald-400 text-emerald-300"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 text-xs">
        {inspectorTab === "engine" ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-zinc-800/80 bg-[#0f131b] p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Runtime Info
              </div>
              <dl className="mt-2 space-y-1.5 font-mono text-[11px]">
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Engine</dt>
                  <dd className="text-zinc-200">{status?.version?.version_serial ?? "offline"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">SIMD</dt>
                  <dd className="text-emerald-300">{status?.version?.simd_backend ?? "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Crates / Ext Deps</dt>
                  <dd className="text-zinc-200">
                    {status?.version
                      ? `${status.version.crates} / ${status.version.external_rust_deps}`
                      : "—"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Port Budget</dt>
                  <dd className="text-sky-300">
                    {status?.portStats
                      ? `${status.portStats.remaining} / ${status.portStats.total_budget}`
                      : "—"}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-zinc-500">Fock Entries</dt>
                  <dd className="text-zinc-200">
                    {status?.fockStats
                      ? `${status.fockStats.entries} / ${status.fockStats.capacity}`
                      : "—"}
                  </dd>
                </div>
              </dl>
            </div>

            {verifyResult ? (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3">
                <div className="flex items-center justify-between font-mono text-xs text-emerald-300">
                  <span>36-Engine Self-Test</span>
                  <span>
                    {verifyResult.passed}/{verifyResult.total} PASS
                  </span>
                </div>
                <div className="mt-2 space-y-1 font-mono text-[10px] text-zinc-300">
                  {Object.entries(verifyResult.metrics).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <span className="truncate text-zinc-500">{k}</span>
                      <span>{typeof v === "number" ? v.toExponential(2) : String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {inspectorTab === "fock" ? (
          <div className="space-y-3">
            <div className="space-y-2 rounded-lg border border-zinc-800/80 bg-[#0f131b] p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Write to Fock Store
              </div>
              <input
                value={fockKey}
                onChange={(e) => setFockKey(e.target.value)}
                placeholder="Key (e.g. ntt)"
                className="w-full rounded border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100"
              />
              <input
                value={fockVal}
                onChange={(e) => setFockVal(e.target.value)}
                placeholder="Value (e.g. 998244353 primitive root 3)"
                className="w-full rounded border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100"
              />
              <button
                type="button"
                disabled={busy || !fockKey.trim() || !fockVal.trim()}
                onClick={() => {
                  void runRpc("core.retrieve_from_dir", {
                    dir: activeWorkspace ?? ".",
                    target_var: fockKey,
                    topics: fockVal
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  });
                }}
                className="w-full rounded bg-emerald-600/90 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                Retrieve &amp; Specialize
              </button>
            </div>

            <div className="space-y-2 rounded-lg border border-zinc-800/80 bg-[#0f131b] p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Path A Core Probe
              </div>
              <div className="flex gap-1.5">
                <input
                  value={fockQuery}
                  onChange={(e) => setFockQuery(e.target.value)}
                  placeholder="Optional note..."
                  className="flex-1 rounded border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runRpc("core.retrieve_specialize", {})}
                  className="rounded bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-700 disabled:opacity-40"
                >
                  Run Core
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {inspectorTab === "site" ? (
          <div className="space-y-3">
            <div className="space-y-2 rounded-lg border border-zinc-800/80 bg-[#0f131b] p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Grothendieck Site Oracle
              </div>
              <button
                type="button"
                disabled={busy || !activeWorkspace}
                onClick={() => void runRpc("site.scan", { root: activeWorkspace })}
                className="w-full rounded bg-sky-600/90 py-1.5 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-40"
              >
                Scan Active Workspace
              </button>
              <div className="flex gap-1.5 pt-1">
                <input
                  value={siteQuery}
                  onChange={(e) => setSiteQuery(e.target.value)}
                  placeholder="Query symbols / code..."
                  className="flex-1 rounded border border-zinc-800 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100"
                />
                <button
                  type="button"
                  disabled={busy || !siteQuery.trim()}
                  onClick={() => void runRpc("site.query", { query: siteQuery, top_k: 8 })}
                  className="rounded bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200 hover:bg-zinc-700 disabled:opacity-40"
                >
                  Search
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {inspectorTab === "git" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-emerald-300">
                {gitSnapshot?.isGitRepo ? gitSnapshot.branch : "Not a git repo"}
              </span>
              <button
                type="button"
                onClick={() => void refreshGit()}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
            </div>

            {gitSnapshot?.files.length ? (
              <div className="space-y-1 font-mono text-[11px]">
                {gitSnapshot.files.map((f) => (
                  <div
                    key={f.path}
                    className="flex items-center gap-2 rounded bg-zinc-900/80 px-2 py-1"
                  >
                    <span className="text-amber-400">{f.code}</span>
                    <span className="truncate text-zinc-300">{f.path}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-zinc-500">Working tree clean.</div>
            )}

            {gitSnapshot?.diff ? (
              <pre className="max-h-96 overflow-auto rounded border border-zinc-800 bg-zinc-950 p-2 font-mono text-[10px] leading-relaxed text-zinc-300">
                {gitSnapshot.diff}
              </pre>
            ) : null}
          </div>
        ) : null}
      </div>
    </aside>
  );
}
