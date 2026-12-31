import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("grain", {
  status: () => ipcRenderer.invoke("grain:status"),
  startDaemon: () => ipcRenderer.invoke("grain:startDaemon"),
  stopDaemon: () => ipcRenderer.invoke("grain:stopDaemon"),
  sendMessage: (message: string) => ipcRenderer.invoke("grain:sendMessage", message),
  getHistory: () => ipcRenderer.invoke("grain:getHistory"),
  resetChat: () => ipcRenderer.invoke("grain:resetChat"),
  searchIngest: (id: string, text: string) => ipcRenderer.invoke("grain:searchIngest", id, text),
  rpcCall: (method: string, params?: unknown) => ipcRenderer.invoke("grain:rpcCall", method, params),
});
