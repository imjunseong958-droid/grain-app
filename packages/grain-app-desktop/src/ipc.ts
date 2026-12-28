import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { dialog, ipcMain, type BrowserWindow } from "electron";
import type { GrainBridge } from "@grain/app-bridge";

export function registerGrainIpc(
  bridge: GrainBridge,
  getWindow: () => BrowserWindow | null,
): void {
  ipcMain.handle("grain:status", () => bridge.getStatus());

  ipcMain.handle(
    "grain:rpc",
    (_event, method: string, params?: Record<string, unknown>) =>
      bridge.callRpc(method, params ?? {}),
  );

  ipcMain.handle("grain:daemon:start", () => bridge.startDaemon());
  ipcMain.handle("grain:daemon:stop", () => bridge.stopDaemon());

  ipcMain.handle("grain:git:inspect", (_event, root: string) =>
    bridge.getWorkspaceGit(root),
  );

  ipcMain.handle("grain:workspace:defaults", () => {
    const home = os.homedir();
    const candidates = [
      path.join(home, "grain-cog"),
      path.join(home, "grain-cli"),
      path.join(home, "grain-app"),
    ];
    return candidates.filter((dir) => {
      try {
        return fs.statSync(dir).isDirectory();
      } catch {
        return false;
      }
    });
  });

  ipcMain.handle("grain:workspace:pick", async () => {
    const win = getWindow();
    const res = win
      ? await dialog.showOpenDialog(win, { properties: ["openDirectory"] })
      : await dialog.showOpenDialog({ properties: ["openDirectory"] });
    if (res.canceled || res.filePaths.length === 0) {
      return null;
    }
    return res.filePaths[0] ?? null;
  });
}
