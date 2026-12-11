import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { registerSW } from './lib/push';
import './styles.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
// Service worker: lets the Home Screen app receive phone alerts (push). Harmless where push isn't available.
if (import.meta.env.PROD) window.addEventListener('load', () => { registerSW(); });
