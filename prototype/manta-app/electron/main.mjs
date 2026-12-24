import { app, BrowserWindow, ipcMain, Menu, nativeTheme, shell } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WINDOW_DEFAULTS = {
  width: 1200,
  height: 800,
  minWidth: 600,
  minHeight: 400,
};

const THEME_BG = {
  light: "#FAF9F5",
  dark: "#262624",
};

let mainWindow = null;

const isBackgroundLaunch = process.env.ORCA_BACKGROUND_LAUNCH === "1";
const remoteDebuggingPort = process.env.ORCA_PROTOTYPE_CDP_PORT;

if (remoteDebuggingPort) {
  app.commandLine.appendSwitch("remote-debugging-port", remoteDebuggingPort);
  app.commandLine.appendSwitch("remote-allow-origins", "*");
}

function buildAppMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: "about" },
              { type: "separator" },
              { role: "services" },
              { type: "separator" },
              { role: "hide" },
              { role: "hideOthers" },
              { role: "unhide" },
              { type: "separator" },
              { role: "quit" },
            ],
          },
        ]
      : []),
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        { role: "toggleDevTools" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    {
      label: "Window",
      submenu: [
        { role: "minimize" },
        { role: "zoom" },
        ...(isMac ? [{ type: "separator" }, { role: "front" }] : [{ role: "close" }]),
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  const isMac = process.platform === "darwin";

  const win = new BrowserWindow({
    width: WINDOW_DEFAULTS.width,
    height: WINDOW_DEFAULTS.height,
    minWidth: WINDOW_DEFAULTS.minWidth,
    minHeight: WINDOW_DEFAULTS.minHeight,
    backgroundColor: THEME_BG.light,
    show: false,
    ...(isMac
      ? {
          titleBarStyle: "hiddenInset",
          trafficLightPosition: { x: 16, y: 16 },
        }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: !isBackgroundLaunch,
    },
  });

  win.once("ready-to-show", () => {
    if (!isBackgroundLaunch) {
      win.show();
    }
  });

  win.on("focus", () => {
    win.webContents.send("desktop:focus-change", true);
  });
  win.on("blur", () => {
    win.webContents.send("desktop:focus-change", false);
  });
  win.on("enter-full-screen", () => {
    win.webContents.send("desktop:fullscreen-change", true);
  });
  win.on("leave-full-screen", () => {
    win.webContents.send("desktop:fullscreen-change", false);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  const startUrl = process.env.ELECTRON_START_URL;
  if (startUrl) {
    void win.loadURL(startUrl);
  } else {
    void win.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  mainWindow = win;
  return win;
}

ipcMain.handle("desktop:get-state", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  return {
    platform: process.platform === "darwin" ? "macos-desktop" : "web",
    isFocused: win ? win.isFocused() : true,
    isFullScreen: win ? win.isFullScreen() : false,
  };
});

ipcMain.on("desktop:set-theme", (event, mode) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const resolved = mode === "dark" ? "dark" : "light";
  nativeTheme.themeSource = resolved;
  if (win && !win.isDestroyed()) {
    win.setBackgroundColor(THEME_BG[resolved]);
  }
});

app.setName("Manta Classic Prototype");
app.setPath("userData", path.join(app.getPath("appData"), "manta-classic-prototype"));

app.whenReady().then(() => {
  buildAppMenu();
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
