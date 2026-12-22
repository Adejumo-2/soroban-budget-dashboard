import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import NewVersionNotice from './components/NewVersionNotice';
import SiteFooter from './components/SiteFooter';
import Dashboard from './pages/Dashboard';
import type { SourceKind } from './problemReport';
import { I18nProvider } from './i18n';

function App() {
  // The footer stays when the page fails, so the page tells it what kind of source is loaded.
  const [sourceKind, setSourceKind] = useState<SourceKind>('sample');
  return (
    <I18nProvider>
      <NewVersionNotice />
      <ErrorBoundary level="page">
        <Router>
          <Routes>
            <Route path="/" element={<Dashboard onSourceKind={setSourceKind} />} />
          </Routes>
        </Router>
      </ErrorBoundary>
      <SiteFooter source={sourceKind} />
    </I18nProvider>
  );
}

export default App;
