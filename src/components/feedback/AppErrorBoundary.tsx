import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { primary } from '@/components/ui/classes';

type Props = { children: ReactNode; resetKey?: string };
type State = { failed: boolean; resetKey?: string };

/** Si una pantalla falla al renderizar, muestra un aviso en lugar de dejar la página en blanco. */
export class AppErrorBoundary extends Component<Props, State> {
  state: State = { failed: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    // Al navegar a otra ruta se vuelve a intentar: el fallo puede ser propio de la pantalla anterior.
    if (props.resetKey === state.resetKey) return null;
    return { failed: false, resetKey: props.resetKey };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    return this.state.failed ? <ErrorFallback /> : this.props.children;
  }
}

function ErrorFallback() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-screen items-center justify-center p-6 text-foreground">
      <section className="app-panel w-full max-w-md text-center" role="alert">
        <h1 className="text-2xl font-bold">{t('app.errorBoundary.title')}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t('app.errorBoundary.description')}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button type="button" className={primary} onClick={() => window.location.reload()}>
            {t('app.errorBoundary.reload')}
          </button>
          <a className="app-button app-button--secondary" href="/">
            {t('app.errorBoundary.home')}
          </a>
        </div>
      </section>
    </main>
  );
}
