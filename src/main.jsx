import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/fraunces/latin-700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import Providers from './context/AppContext';
import { ErrorBoundary } from './components/UI';
import App from './App';
import './styles/base.css';
import './styles/room.css';
import './styles/catalog.css';
import './styles/responsive.css';
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <HashRouter>
        <Providers>
          <App />
        </Providers>
      </HashRouter>
    </ErrorBoundary>
  </StrictMode>,
);
