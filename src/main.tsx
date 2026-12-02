import '@fontsource-variable/manrope';
import './app/styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { env } from './shared/config/env';

async function bootstrap(container: HTMLElement) {
  if (env.useMockApi) {
    try {
      const { startMockApi } = await import('./mocks/browser');
      await startMockApi();
    } catch (error) {
      console.error('Mock API не запустился: запросы к данным работать не будут.', error);
    }
  }
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

const container = document.getElementById('root');
if (!container) throw new Error('Не найден корневой элемент #root');
void bootstrap(container);
