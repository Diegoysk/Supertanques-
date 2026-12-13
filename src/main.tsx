import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Si algo falla al arrancar, muestra el motivo en pantalla en vez de dejarla en blanco.
class Falla extends Component<{ children: ReactNode }, { e: string }> {
  state = { e: '' }
  static getDerivedStateFromError(e: unknown) { return { e: String(e) } }
  render() {
    return this.state.e
      ? <div style={{ padding: 24, color: '#fff', fontFamily: 'sans-serif' }}><h2>VerifiQ no pudo iniciar</h2><p style={{ color: '#AFC7E8' }}>Revisa las variables de Netlify y vuelve a desplegar.</p><pre style={{ whiteSpace: 'pre-wrap', color: '#FFD000' }}>{this.state.e}</pre></div>
      : this.props.children
  }
}

createRoot(document.getElementById('root')!).render(<StrictMode><Falla><App /></Falla></StrictMode>)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
