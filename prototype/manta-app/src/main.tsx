import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Prototype render error:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="cds-app-shell items-center justify-center p-8">
          <div className="max-w-md p-6 rounded-2xl border border-border-token bg-surface-2 shadow-popover flex flex-col gap-3">
            <h1 className="font-prose text-[18px] font-medium text-ink-primary m-0">
              Something went wrong
            </h1>
            <p className="text-[13px] font-mono text-ink-secondary m-0 break-words">
              {this.state.error.message}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="cds-btn cds-btn--strong cds-btn--sm"
                onClick={() => this.setState({ error: null })}
              >
                Recover
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
