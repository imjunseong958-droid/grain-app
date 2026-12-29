import { create } from "zustand";
import type {
  BridgeStatus,
  ComposerMode,
  GrainVerifyAllResult,
  TimelineEntry,
  WorkspaceGitSnapshot,
} from "../types/grain.d.ts";

export type InspectorTab = "fock" | "site" | "git" | "engine";

interface GrainStore {
  status: BridgeStatus | null;
  loadingStatus: boolean;
  workspaces: string[];
  activeWorkspace: string;
  mode: ComposerMode;
  busy: boolean;
  timeline: TimelineEntry[];
  verifyResult: GrainVerifyAllResult | null;
  gitSnapshot: WorkspaceGitSnapshot | null;
  inspectorTab: InspectorTab;

  init: () => Promise<void>;
  refreshStatus: () => Promise<void>;
  refreshGit: (root?: string) => Promise<void>;
  setActiveWorkspace: (root: string) => void;
  addWorkspace: () => Promise<void>;
  setMode: (mode: ComposerMode) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  toggleDaemon: () => Promise<void>;
  runRpc: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
  runTool: (
    label: string,
    params: Record<string, unknown>,
    exec: () => Promise<unknown>,
  ) => Promise<unknown>;
  runVerifyAll: () => Promise<void>;
  clearTimeline: () => void;
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useGrainStore = create<GrainStore>((set, get) => ({
  status: null,
  loadingStatus: false,
  workspaces: [],
  activeWorkspace: "",
  mode: "research.plan",
  busy: false,
  timeline: [],
  verifyResult: null,
  gitSnapshot: null,
  inspectorTab: "engine",

  init: async () => {
    if (!window.grain) return;
    const defaults = await window.grain.getDefaultWorkspaces();
    const active = defaults[0] ?? "";
    set({ workspaces: defaults, activeWorkspace: active });
    await get().refreshStatus();
    if (active) {
      await get().refreshGit(active);
    }
  },

  refreshStatus: async () => {
    if (!window.grain) return;
    set({ loadingStatus: true });
    try {
      const status = await window.grain.getStatus();
      set({ status });
    } finally {
      set({ loadingStatus: false });
    }
  },

  refreshGit: async (root?: string) => {
    if (!window.grain) return;
    const target = root ?? get().activeWorkspace;
    if (!target) return;
    const snap = await window.grain.inspectGit(target);
    set({ gitSnapshot: snap });
  },

  setActiveWorkspace: (root: string) => {
    set({ activeWorkspace: root });
    void get().refreshGit(root);
  },

  addWorkspace: async () => {
    if (!window.grain) return;
    const picked = await window.grain.pickWorkspace();
    if (!picked) return;
    const existing = get().workspaces;
    const next = existing.includes(picked) ? existing : [...existing, picked];
    set({ workspaces: next, activeWorkspace: picked });
    void get().refreshGit(picked);
  },

  setMode: (mode) => set({ mode }),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),

  toggleDaemon: async () => {
    if (!window.grain) return;
    set({ busy: true });
    try {
      if (get().status?.daemonRunning) {
        await window.grain.stopDaemon();
      } else {
        await window.grain.startDaemon();
      }
      await get().refreshStatus();
    } finally {
      set({ busy: false });
    }
  },

  runRpc: async (method, params = {}) => {
    if (!window.grain) return null;
    set({ busy: true });
    const startedAt = performance.now();
    try {
      const result = await window.grain.callRpc(method, params);
      const entry: TimelineEntry = {
        id: uid(),
        timestamp: new Date().toLocaleTimeString(),
        method,
        params,
        durationMs: Math.round(performance.now() - startedAt),
        ok: true,
        result,
      };
      set((s) => ({ timeline: [entry, ...s.timeline] }));
      await get().refreshStatus();
      return result;
    } catch (err) {
      const entry: TimelineEntry = {
        id: uid(),
        timestamp: new Date().toLocaleTimeString(),
        method,
        params,
        durationMs: Math.round(performance.now() - startedAt),
        ok: false,
        error: (err as Error).message,
      };
      set((s) => ({ timeline: [entry, ...s.timeline] }));
      return null;
    } finally {
      set({ busy: false });
    }
  },

  runTool: async (label, params, exec) => {
    set({ busy: true });
    const startedAt = performance.now();
    try {
      const result = await exec();
      const entry: TimelineEntry = {
        id: uid(),
        timestamp: new Date().toLocaleTimeString(),
        method: label,
        params,
        durationMs: Math.round(performance.now() - startedAt),
        ok: true,
        result,
      };
      set((s) => ({ timeline: [entry, ...s.timeline] }));
      return result;
    } catch (err) {
      const entry: TimelineEntry = {
        id: uid(),
        timestamp: new Date().toLocaleTimeString(),
        method: label,
        params,
        durationMs: Math.round(performance.now() - startedAt),
        ok: false,
        error: (err as Error).message,
      };
      set((s) => ({ timeline: [entry, ...s.timeline] }));
      return null;
    } finally {
      set({ busy: false });
    }
  },

  runVerifyAll: async () => {
    const res = (await get().runRpc("grain.verify_all", {})) as GrainVerifyAllResult | null;
    if (res) {
      set({ verifyResult: res, inspectorTab: "engine" });
    }
  },

  clearTimeline: () => set({ timeline: [] }),
}));
