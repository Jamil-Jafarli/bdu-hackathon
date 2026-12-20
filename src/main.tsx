import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import Portal from './Portal';
import './styles.css';

const isPortal = window.location.pathname === '/portal' || window.location.pathname.startsWith('/portal/');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isPortal ? <Portal /> : <App />}
  </React.StrictMode>,
);
