"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = { children: ReactNode };

type State = { error: Error | null };

export class ClientErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ClientErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mx-auto flex min-h-[40vh] max-w-lg flex-col items-center justify-center gap-4 bg-background px-6 py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/10">
            <AlertTriangle className="h-6 w-6 text-rose-200" aria-hidden />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-white">This view couldn&apos;t load</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {this.state.error.message || "Something went wrong while rendering the page."}
            </p>
          </div>
          <Button
            type="button"
            onClick={() => this.setState({ error: null })}
          >
            Try again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
