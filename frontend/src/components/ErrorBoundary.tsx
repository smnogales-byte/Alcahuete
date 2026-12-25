import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, LogOut } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  };

  private handleLogout = () => {
    localStorage.removeItem("sandav_token");
    localStorage.removeItem("sandav_user");
    localStorage.removeItem("sandav_active_bodega");
    window.location.href = "/";
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#EDEBEC] flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border border-zinc-200 text-center space-y-6">
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-zinc-900 tracking-tight">
                Se detectó una inconsistencia
              </h2>
              <p className="text-zinc-500 text-sm mt-2 font-medium">
                La aplicación encontró un detalle al renderizar la vista. No te preocupes, tus datos están protegidos.
              </p>
              {this.state.error && (
                <div className="mt-4 p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-600 font-mono text-left overflow-auto max-h-32">
                  {this.state.error.message}
                </div>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={this.handleReset}
                className="flex-1 py-3 px-4 rounded-xl bg-zinc-900 text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-zinc-800 transition-all active:scale-[0.98]"
              >
                <RefreshCw className="w-4 h-4" />
                Recargar Sistema
              </button>
              <button
                onClick={this.handleLogout}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 font-bold text-sm flex items-center justify-center gap-2 hover:bg-rose-100 transition-all active:scale-[0.98]"
              >
                <LogOut className="w-4 h-4" />
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
