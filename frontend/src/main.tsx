import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Apply saved dark mode before render to avoid flash
const savedUi = localStorage.getItem('crm-ui');
if (savedUi) {
  try {
    const { state } = JSON.parse(savedUi) as { state?: { isDarkMode?: boolean } };
    if (state?.isDarkMode) {
      document.documentElement.classList.add('dark');
    }
  } catch {
    // ignore
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
