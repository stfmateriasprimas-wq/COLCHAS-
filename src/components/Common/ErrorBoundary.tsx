import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, Trash2 } from 'lucide-react';
import { pruneStorageCaches } from '../../services/safeStorage';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    isQuotaError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    const isQuota = 
      error?.name === 'QuotaExceededError' ||
      String(error?.message || '').toLowerCase().includes('quota');
    return { hasError: true, error, errorInfo: null, isQuotaError: isQuota };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
    const isQuota = 
      error?.name === 'QuotaExceededError' ||
      String(error?.message || '').toLowerCase().includes('quota');
    
    if (isQuota) {
      console.warn('[ErrorBoundary] Almacenamiento saturado (QuotaExceeded). Purgando cachés pesadas automáticamente...');
      pruneStorageCaches();
    }
    
    (this as any).setState({ errorInfo, isQuotaError: isQuota });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handlePurgeAndReload = () => {
    pruneStorageCaches();
    window.location.reload();
  };

  private handleReset = () => {
    (this as any).setState({ hasError: false, error: null, errorInfo: null, isQuotaError: false });
    if (window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  public render() {
    if (this.state.hasError) {
      const isQuota = this.state.isQuotaError || String(this.state.error?.message || '').toLowerCase().includes('quota');

      return (
        <div className="min-h-screen bg-[#0c1017] text-white flex items-center justify-center p-4 font-sans select-none">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl">
            <div className={`w-14 h-14 rounded-2xl ${isQuota ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'} border flex items-center justify-center mx-auto shadow-inner`}>
              <AlertTriangle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-black tracking-tight text-white">
                STF GROUP — Control de Calidad
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {isQuota 
                  ? 'El almacenamiento temporal del navegador se ha saturado por acumulación de fotos y datos en caché. Ya hemos liberado espacio para ti.'
                  : 'Se detectó una excepción en la vista actual. Tu sesión y datos están seguros.'}
              </p>
              {this.state.error && (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-xl text-[11px] font-mono text-rose-400 break-words text-left">
                  {this.state.error.message || 'Error inesperado'}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 pt-2">
              {isQuota ? (
                <button
                  type="button"
                  onClick={this.handlePurgeAndReload}
                  className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black uppercase flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Liberar Caché y Reanudar</span>
                </button>
              ) : null}

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="flex-1 py-3 px-4 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-black uppercase flex items-center justify-center gap-2 transition cursor-pointer shadow-md"
                >
                  <Home className="w-4 h-4" />
                  <span>Volver al Inicio</span>
                </button>
                <button
                  type="button"
                  onClick={this.handleReload}
                  className="flex-1 py-3 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-black uppercase flex items-center justify-center gap-2 transition cursor-pointer border border-zinc-700"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Recargar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
export default ErrorBoundary;
