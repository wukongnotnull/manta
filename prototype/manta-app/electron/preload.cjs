const { contextBridge, ipcRenderer, webFrame } = require("electron");

contextBridge.exposeInMainWorld("claudeDesktop", {
  isElectron: true,
  platform: process.platform === "darwin" ? "macos-desktop" : "web",
  getState: () => ipcRenderer.invoke("desktop:get-state"),
  getZoomFactor: () => webFrame.getZoomFactor(),
  setTheme: (mode) => ipcRenderer.send("desktop:set-theme", mode),
  onFocusChange: (callback) => {
    const listener = (_event, focused) => callback(Boolean(focused));
    ipcRenderer.on("desktop:focus-change", listener);
    return () => ipcRenderer.removeListener("desktop:focus-change", listener);
  },
  onFullScreenChange: (callback) => {
    const listener = (_event, fullScreen) => callback(Boolean(fullScreen));
    ipcRenderer.on("desktop:fullscreen-change", listener);
    return () => ipcRenderer.removeListener("desktop:fullscreen-change", listener);
  },
});
