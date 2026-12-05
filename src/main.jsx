import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import '@fontsource-variable/plus-jakarta-sans';
import './index.css';
import { warmUp } from './lib/api';

registerSW({ immediate: true });
warmUp();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
