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
});
