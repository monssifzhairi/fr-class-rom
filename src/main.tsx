import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
// Self-hosted fonts: Inter (Latin + Latin-Extended) + Noto Sans Arabic (Arabic)
// font-display: swap — subset Latin + Latin-Extended via @fontsource
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter-tight/500.css';
import '@fontsource/inter-tight/600.css';
import '@fontsource/inter-tight/700.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/500.css';
import '@fontsource/noto-sans-arabic/600.css';
import '@fontsource/noto-sans-arabic/700.css';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';

// Global error handler for uncaught JavaScript errors
window.addEventListener('error', (event) => {
  console.error('Uncaught JavaScript error:', event.error?.message ?? event.message, {
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
  });
});

// Global handler for unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason?.message ?? event.reason);
});

const container = document.getElementById('root');
if (!container) {
  console.error('Root element #root not found in DOM.');
  throw new Error('Root element #root not found in DOM.');
}

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);