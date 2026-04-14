import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/ErrorBoundary';

console.log('fetch exists:', !!window.fetch);

window.onerror = function(message, source, lineno, colno, error) {
  if (typeof message === 'string' && message.includes('Cannot set property fetch')) {
    console.warn('Suppressed extension error:', message);
    return true; // Suppress the error
  }
  return false;
};

window.addEventListener('unhandledrejection', (event) => {
  if (typeof event.reason === 'string' && event.reason.includes('Cannot set property fetch')) {
    console.warn('Suppressed extension rejection:', event.reason);
    event.preventDefault();
  }
});

import { BrowserRouter } from 'react-router';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
