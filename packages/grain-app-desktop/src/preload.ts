import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("grain", {
  getStatus: () => ipcRenderer.invoke("grain:status"),
  callRpc: (method: string, params?: Record<string, unknown>) =>
    ipcRenderer.invoke("grain:rpc", method, params),
  startDaemon: () => ipcRenderer.invoke("grain:daemon:start"),
  stopDaemon: () => ipcRenderer.invoke("grain:daemon:stop"),
  inspectGit: (root: string) => ipcRenderer.invoke("grain:git:inspect", root),
  getDefaultWorkspaces: () => ipcRenderer.invoke("grain:workspace:defaults"),
  pickWorkspace: () => ipcRenderer.invoke("grain:workspace:pick"),
  searchPapers: (opts: { query: string; source?: string; max?: number }) =>
    ipcRenderer.invoke("grain:cli:papers", opts),
  runGh: (opts: { action: string; repo?: string; query?: string; state?: string; limit?: number }) =>
    ipcRenderer.invoke("grain:cli:gh", opts),
  runResearch: (opts: { goal: string; rounds?: number; source?: string; root?: string }) =>
    ipcRenderer.invoke("grain:cli:research", opts),
});
