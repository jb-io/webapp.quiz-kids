import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';

import App from './App.tsx';
import { supportManyFingers } from './components/touch.ts';
import { StateProvider } from './state/StateProvider.tsx';
import './styles/base.css';
import './styles/shell.css';
import './styles/kinds-tap.css';
import './styles/kinds-draw.css';

supportManyFingers();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <StateProvider>
        <App />
      </StateProvider>
    </HashRouter>
  </StrictMode>,
);

// Offline mode (Architecture.md, A8): build only, and not for the standalone
// file, which needs neither. If it fails, the app simply needs the network.
if (import.meta.env.PROD && location.protocol.startsWith('http') && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
// Ask the browser not to clear stars and stickers when space runs low.
navigator.storage?.persist?.().catch(() => undefined);
