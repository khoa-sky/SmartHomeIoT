import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { registerPwa } from './services/pwa'
registerPwa()
const preview = import.meta.env.VITE_SORA_SIMULATION === 'true' ? import('./preview.jsx') : Promise.resolve(null)
preview.then(sim => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App networkTransport={sim?.wifiSimulator} PreviewPanel={sim?.PreviewPanel} />
    </React.StrictMode>
  )
})
