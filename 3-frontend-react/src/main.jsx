import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { registerPwa } from './services/pwa'
registerPwa()
function mount(props) {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode><App {...props} /></React.StrictMode>
  )
}
if (import.meta.env.VITE_SORA_SIMULATION === 'true') {
  import('./preview.jsx').then(sim => mount({ networkTransport: sim.wifiSimulator, PreviewPanel: sim.PreviewPanel }))
} else {
  mount({})
}
