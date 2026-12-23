import { Component, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import WeddingApp from './WeddingApp'
import './index.css'

class WeddingErrorBoundary extends Component<{ children: ReactNode }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    return this.state.error ? (
      <main className="p-10 text-center">
        <h2>Majlis gagal dibuka</h2>
        <p>Semak pautan atau kebenaran storan pelayar.</p>
        <a className="btn" href="/kahwin.html">
          Buka kamera tempatan
        </a>
      </main>
    ) : (
      this.props.children
    )
  }
}
createRoot(document.getElementById('root')!).render(
  <WeddingErrorBoundary>
    <WeddingApp />
  </WeddingErrorBoundary>,
)
