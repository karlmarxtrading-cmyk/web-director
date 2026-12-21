import { Component, StrictMode } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { diagnostics } from '../infra/diagnostics.ts'
import { downloadBackup } from '../features/ProjectBar.tsx'
import { App } from './App.tsx'
import { boot } from './store.ts'

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } { return { failed: true } }
  override componentDidCatch(e: Error): void { diagnostics.note('render-error', { name: e.name }) }
  override render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return (
      <section id="tujuan" className="stage">
        <h2 id="judul-tujuan" tabIndex={-1}>Editor UI/UX DIRECTOR berhenti</h2>
        <p>Perubahan yang bertanda tersimpan tetap ada. Unduh cadangan sebelum memuat ulang.</p>
        <div className="choices"><button type="button" className="button" onClick={downloadBackup}>Unduh cadangan</button><button type="button" className="button quiet" onClick={() => this.setState({ failed: false })}>Coba tampilkan lagi</button></div>
      </section>
    )
  }
}

const host = document.getElementById('editor')
if (host) {
  createRoot(host).render(<StrictMode><Guard><App /></Guard></StrictMode>)
  void boot()
}
