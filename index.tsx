import React from 'react';
import ReactDOM from 'react-dom/client';
import './i18n';
import './index.css';
import App from './App';

if (import.meta.env.DEV && typeof window !== 'undefined') {
  try {
    if ('serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker
        .getRegistrations()
        .then(async (registrations) => {
          if (registrations.length === 0) return;
          await Promise.all(registrations.map((reg) => reg.unregister().catch(() => {})));
          if ('caches' in window) {
            const keys = await caches.keys().catch(() => [] as string[]);
            await Promise.all(keys.map((key) => caches.delete(key).catch(() => {})));
          }
          if (hadController) {
            let reloaded = false;
            try {
              reloaded = sessionStorage.getItem('dev_sw_cleaned') === '1';
              sessionStorage.setItem('dev_sw_cleaned', '1');
            } catch {
              // Ignore sessionStorage restrictions in sandboxed iframes
            }
            if (!reloaded) {
              window.location.reload();
            }
          }
        })
        .catch(() => {});
    }
  } catch {
    // Ignore restricted browser storage/worker APIs in sandboxed iframes
  }
}

interface ErrorBoundaryState {
  error: Error | null;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };
  declare props: Readonly<{ children: React.ReactNode }>;

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-slate-800/90 border border-amber-500/40 rounded-2xl p-6 shadow-xl">
            <h1 className="text-xl font-bold text-amber-400 mb-2">
              Unable to display the page
            </h1>
            <p className="text-sm text-slate-300 mb-4">
              An unexpected error occurred while loading the application.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </React.StrictMode>
);
