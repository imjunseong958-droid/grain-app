import type { GrainBridge } from "@grain/app-bridge";
import { ipcMain } from "electron";

export function registerGrainIpc(bridge: GrainBridge): void {
  ipcMain.handle("grain:status", () => bridge.status());
  ipcMain.handle("grain:startDaemon", () => bridge.startDaemon());
  ipcMain.handle("grain:stopDaemon", () => bridge.stopDaemon());
  ipcMain.handle("grain:sendMessage", (_ev, message: string) => bridge.sendMessage(message));
  ipcMain.handle("grain:getHistory", () => bridge.getHistory());
  ipcMain.handle("grain:resetChat", () => bridge.resetChat());
  ipcMain.handle("grain:searchIngest", (_ev, id: string, text: string) =>
    bridge.searchIngest(id, text),
  );
  ipcMain.handle("grain:rpcCall", (_ev, method: string, params?: unknown) =>
    bridge.rpcCall(method, params),
  );
}
