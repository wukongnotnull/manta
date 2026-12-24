/**
 * Interaction guards and Web Audio feedback from references/interaction-guards.md
 * and assets/tokens/claude-classic.runtime.json.
 */

export const RUNTIME_GUARDS = {
  webkitImePostCompositionWindowMs: 500,
  scrollPinCooldownMs: 150,
  scrollPinBottomTolerancePx: 40,
  pointerDragDeadzonePx: 4,
  copyCheckDecayMs: 2500,
  userBlockCollapseThresholdPx: 300,
  artifactMinWidthPx: 420,
  chatMinWidthPx: 380,
  artifactCollapseThresholdPx: 240,
  responsiveSidebarBreakpointPx: 900,
} as const;

export function isWebKitBrowser(): boolean {
  return typeof navigator !== "undefined" && /Apple Computer/.test(navigator.vendor || "");
}

export function shouldBlockImeEnter(
  e: {
    key: string;
    isComposing?: boolean;
    nativeEvent?: { isComposing?: boolean };
    keyCode?: number;
    timeStamp: number;
    preventDefault: () => void;
  },
  lastCompositionEndRef: { current: number }
): boolean {
  const composing = Boolean(e.isComposing || e.nativeEvent?.isComposing || e.keyCode === 229);
  if (composing) return true;

  if (
    isWebKitBrowser() &&
    e.key === "Enter" &&
    Math.abs(e.timeStamp - lastCompositionEndRef.current) <
      RUNTIME_GUARDS.webkitImePostCompositionWindowMs
  ) {
    lastCompositionEndRef.current = -1000;
    e.preventDefault();
    return true;
  }

  return false;
}

export function splitFilenameForMidTruncate(filename: string): { stem: string; ext: string } {
  const lastDot = filename.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === filename.length - 1) {
    return { stem: filename, ext: "" };
  }
  return {
    stem: filename.slice(0, lastDot),
    ext: filename.slice(lastDot),
  };
}

let sharedAudioCtx: AudioContext | null = null;

export function playClassicChime(kind: "send" | "complete", volume = 0.3): void {
  if (typeof window === "undefined") return;
  const clampedVol = Math.min(0.3, Math.max(0, volume));
  const freqs = kind === "send" ? [440, 587.33] : [523.25, 659.25];
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    sharedAudioCtx = sharedAudioCtx || new AudioCtx();
    if (sharedAudioCtx.state === "suspended") {
      void sharedAudioCtx.resume();
    }
    const now = sharedAudioCtx.currentTime;
    const peakGain = 0.2 * clampedVol;

    freqs.forEach((freq, idx) => {
      const osc = sharedAudioCtx!.createOscillator();
      const gain = sharedAudioCtx!.createGain();
      const start = now + idx * 0.045;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
      osc.connect(gain);
      gain.connect(sharedAudioCtx!.destination);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  } catch {
    // Ignore autoplay errors in restricted contexts
  }
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 5 || h >= 22) return "Hello, night owl";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function formatShortTime(): string {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}
