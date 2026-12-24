/// <reference types="vite/client" />

interface ClaudeDesktopBridge {
  isElectron: boolean;
  platform: "macos-desktop" | "web";
  getState: () => Promise<{
    platform: "macos-desktop" | "web";
    isFocused: boolean;
    isFullScreen: boolean;
  }>;
  getZoomFactor: () => number;
  setTheme: (mode: "light" | "dark") => void;
  onFocusChange: (callback: (focused: boolean) => void) => () => void;
  onFullScreenChange: (callback: (fullScreen: boolean) => void) => () => void;
}

declare global {
  interface Window {
    claudeDesktop?: ClaudeDesktopBridge;
  }
}

export {};
