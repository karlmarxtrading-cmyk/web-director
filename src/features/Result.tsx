import { useRef, useState } from 'react'
import { copyText } from '../infra/exporter.ts'
import { checker, download, useWork } from '../app/store.ts'
import { focusElement } from '../app/ui.ts'
import { Picture } from './Picture.tsx'
import { downloadBackup } from './ProjectBar.tsx'

export function Result() {
  const { document: d, exportStatus, exportNote, downloadNote, project } = useWork()
  const [copied, setCopied] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  const busy = exportStatus === 'checking' || exportStatus === 'building'
  const stale = exportStatus === 'stale' || exportStatus === 'failed'
  if (!d && !busy && !exportNote) return null
  const copy = async () => {
    if (!d) return
    if (await copyText(d.text)) { setCopied('Isi PRD disalin.'); return }
    area.current?.closest('details')?.setAttribute('open', '')
    area.current?.focus()
    area.current?.select()
    setCopied('Browser menolak salin otomatis. Teks sudah dipilih, tekan Ctrl+C atau tahan untuk menyalin.')
  }
  return (
    <section id="hasil" className="stage" aria-labelledby="judul-hasil">
      <h2 id="judul-hasil" tabIndex={-1}>{d ? stale ? 'PRD ini belum memuat perubahan terakhir' : 'PRD-mu siap dibaca' : 'Hasil'}</h2>
      <p role="status" aria-live="polite">{exportNote}{downloadNote && !stale ? ` ${downloadNote}` : ''}</p>
      {busy && <button type="button" className="button quiet" onClick={() => checker.cancel()}>Batalkan pemeriksaan</button>}
      {d && <>
        {stale && <p className="alert">Dokumen di bawah berasal dari revisi {d.revision}. Proyek sekarang revisi {project.revision}. Tekan tombol selesai di bawah layar untuk memeriksa ulang.</p>}
        <div className="result-card">
          <Picture id="state-export-ready" className="state-art" />
          <div>
            <p><strong>{d.slug}.prd</strong> · revisi {d.revision} · {d.requirements.length} persyaratan</p>
            <div className="choices">
              <button type="button" className="button" disabled={exportStatus !== 'available'} onClick={() => download('prd')}>Unduh .prd lagi</button>
              <button type="button" className="button quiet" disabled={exportStatus !== 'available'} onClick={() => download('md')}>Unduh sebagai .md</button>
              <button type="button" className="button quiet" disabled={exportStatus !== 'available'} onClick={() => void copy()}>Salin isi</button>
              <button type="button" className="button quiet" onClick={downloadBackup}>Cadangkan proyek</button>
            </div>
            <p role="status">{copied}</p>
            <p className="hint">Simpan juga cadangannya. Berkas PRD tidak bisa dibuka kembali sebagai proyek, dan draf hanya ada di browser ini.</p>
          </div>
        </div>
        <details className="more"><summary>Baca isi PRD</summary>
          <label htmlFor="isi-prd">Teks PRD revisi {d.revision}</label>
          <textarea id="isi-prd" ref={area} readOnly rows={24} value={d.text} />
        </details>
        <p><button type="button" className="text-button" onClick={() => focusElement('judul-halaman')}>Kembali menyunting halaman</button> <a href="#metodologi">Baca metodologi</a></p>
        <aside className="cta" aria-label="Alat lanjutan">
          <p>Ingin prompt Anda terarah sampai 100% production ready?</p>
          <p>Gunakan <a href="https://vibecoder.laravel.cloud/" target="_blank" rel="noopener noreferrer">PROMPTFORMA</a>.</p>
          <p>Kesiapan rilis tetap memerlukan implementasi, pengujian dan audit.</p>
        </aside>
      </>}
    </section>
  )
}
