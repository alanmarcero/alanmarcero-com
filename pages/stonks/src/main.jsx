import React from 'react';
import ReactDOM from 'react-dom/client';
import ErrorBoundary from '../../../src/components/ErrorBoundary';
import StonksApp from './StonksApp';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <StonksApp />
    </ErrorBoundary>
  </React.StrictMode>,
);
