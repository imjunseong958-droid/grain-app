import path from "node:path";
import { fileURLToPath } from "node:url";
import { GrainBridge } from "@grain/app-bridge";
import { BrowserWindow, app } from "electron";
import { registerGrainIpc } from "./ipc.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bridge = new GrainBridge();
let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 780,
    minWidth: 760,
    minHeight: 560,
    backgroundColor: "#090b10",
    title: "GRAIN-APP (grain-app-0017)",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const devUrl = process.env.GRAIN_APP_DEV_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    const uiIndex = path.resolve(__dirname, "../../grain-app-ui/dist/index.html");
    void mainWindow.loadFile(uiIndex);
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  registerGrainIpc(bridge);
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  void bridge.close();
});
