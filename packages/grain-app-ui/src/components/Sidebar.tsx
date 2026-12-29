import { FolderGit2, FolderPlus, Gauge, Network, ScanSearch, Sparkles } from "lucide-react";
import { useGrainStore } from "../store/useGrainStore.ts";

function basename(p: string): string {
  const parts = p.split("/").filter(Boolean);
  return parts[parts.length - 1] ?? p;
}

export function Sidebar() {
  const {
    workspaces,
    activeWorkspace,
    busy,
    setActiveWorkspace,
    addWorkspace,
    runRpc,
    runVerifyAll,
  } = useGrainStore();

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-800/80 bg-[#0b0e14]">
      <div className="flex items-center justify-between px-3 py-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Workspaces
        </span>
        <button
          type="button"
          onClick={() => void addWorkspace()}
          className="rounded p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
          title="Add local workspace folder"
        >
          <FolderPlus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex flex-col gap-0.5 px-2">
        {workspaces.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-800 px-3 py-4 text-center text-xs text-zinc-500">
            No workspace selected
          </div>
        ) : (
          workspaces.map((ws) => {
            const active = ws === activeWorkspace;
            return (
              <button
                key={ws}
                type="button"
                onClick={() => setActiveWorkspace(ws)}
                className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                  active
                    ? "bg-emerald-500/15 font-medium text-emerald-200 ring-1 ring-emerald-500/30"
                    : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200"
                }`}
                title={ws}
              >
                <FolderGit2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{basename(ws)}</span>
              </button>
            );
          })
        )}
      </div>

      <div className="mt-5 px-3 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Quick Actions
        </span>
      </div>

      <div className="flex flex-col gap-1 px-2 text-xs">
        <button
          type="button"
          disabled={busy || !activeWorkspace}
          onClick={() => void runRpc("site.scan", { root: activeWorkspace })}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <ScanSearch className="h-3.5 w-3.5 text-sky-400" />
          Scan Site Oracle
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runVerifyAll()}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          87-Engine Self-Test
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("kernel.simd_bench", { dim: 256, iters: 200 })}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-amber-400" />
          NEON SIMD Bench
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void runRpc("cluster.consensus", {
              msg: [17, 42, 108, 255],
              corrupt_indices: [1, 6],
            })
          }
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-violet-400" />
          Byzantine RS(8,4)
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("rsi.wake_sleep", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-emerald-400" />
          Wake–Sleep RSI
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void runRpc("memory.sleep_consolidate", {
              episode_masks: [7, 24],
              num_attrs: 5,
              query_mask: 3,
            })
          }
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-sky-400" />
          FCA Sleep Lattice
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("swe.self_host_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-rose-400" />
          Self-Host 10-Bug SWE
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.benchmark", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-cyan-400" />
          PPM/WAV Percept Bench
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void runRpc("cluster.sheaf_merge", { byzantine_nodes: [2, 6] })
          }
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-fuchsia-400" />
          Byzantine Sheaf-Merge
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("compiler.simd_hotswap", { elements: 65536 })}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-lime-400" />
          SIMD PCWC Hot-Swap
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.scattering_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-sky-400" />
          Scattering + Tropical
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("causal.pomdp_plan", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-amber-400" />
          FCI-POMDP Safe Plan
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("rsi.autopoietic_cycle", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          Autopoietic Safety RSI
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("prover.egraph_lean_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-400" />
          E-Graph → Lean 4 Prover
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.se2_discocat_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-cyan-400" />
          SE(2) + DisCoCat QA
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("causal.zonotope_cyclic_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-rose-400" />
          Zonotope POMDP + Cyclic
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("symbolic.poly_reflection_prover", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-300" />
          Poly Reflection Lean 4
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.3d_ph_discocat_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-cyan-300" />
          3D PGL(3)/PH + DisCoCat
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("causal.taylor_zonotope_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-rose-300" />
          Taylor-Zonotope Hybrid
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("symbolic.int_poly_cofactor_prover", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-200" />
          Z[x] Ring + Cofactor Lean 4
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.multiobj_3d_quantifier_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-cyan-200" />
          2-Obj 3D + ∀/∃ DisCoCat
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("causal.nonlinear_taylor_jet_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-rose-200" />
          Nonlinear Lie Taylor-Jet
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("symbolic.groebner_sos_prover", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-100" />
          Gröbner + SOS Lean 4
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.three_obj_occluded_ltl_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-cyan-100" />
          3-Obj 3D + LTL-DisCoCat
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("causal.cbf_4d_taylor_jet_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-rose-100" />
          4D Nonlinear CBF-Zonotope
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("symbolic.ldl_putinar_prover", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-200" />
          LDL^T SOS + Putinar Lean 4
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.four_obj_occluded_mtl_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-cyan-200" />
          4-Obj 3D + MTL-DisCoCat
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("causal.cbf_clf_6d_taylor_jet_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-rose-200" />
          6D CBF×CLF Zonotope
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("symbolic.gram_param_schmudgen_prover", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-300" />
          Gram-λ SOS + Schmüdgen Lean 4
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("percept.four_frame_3d_tracking_stl_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Gauge className="h-3.5 w-3.5 text-cyan-300" />
          4-Frame 3D + STL-DisCoCat
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => void runRpc("causal.obstacle_active_set_multi_cbf_bench", {})}
          className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-zinc-300 transition hover:bg-zinc-800/70 disabled:opacity-40"
        >
          <Network className="h-3.5 w-3.5 text-rose-300" />
          6D Obstacle Multi-CBF QP
        </button>
      </div>

      <div className="mt-auto border-t border-zinc-800/80 p-3 font-mono text-[10px] text-zinc-500">
        <div>Rust · grain-cog-0015</div>
        <div>Go · grain-cli-0015</div>
        <div>TS · grain-app-0015</div>
      </div>
    </aside>
  );
}
