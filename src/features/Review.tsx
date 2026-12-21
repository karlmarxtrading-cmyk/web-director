import { activeComponents, reviewFingerprint } from '../domain/project.ts'
import { activeCapabilities, engineOf, needsNetwork } from '../rules/resolver.ts'
import { informationArchitecture, productUnderstanding } from '../rules/modules.ts'
import { dispatch, useWork } from '../app/store.ts'
import { Check } from './fields.tsx'

/** Tujuan berdampingan dengan ringkasan yang dapat dibuktikan dari pilihan. */
export function Review() {
  const p = useWork((s) => s.project)
  const now = reviewFingerprint(p)
  const facts = new Map(productUnderstanding(p).known)
  const caps = activeCapabilities(p)
  const get = (k: string) => caps.find((c) => c.engineRef === k)
  const option = (ref: string, key: string) => { const c = get(ref); return c ? engineOf(c).fields.find((f) => f.key === key)?.options?.find(([v]) => v === c.config[key])?.[1] : undefined }
  const routes = informationArchitecture(p).routes.slice(0, 8)
  const custom = caps.filter((c) => c.engineRef === 'X')
  return (
    <section className="review" aria-labelledby="judul-tinjauan">
      <h3 id="judul-tinjauan" tabIndex={-1}>Cocokkan dengan tujuanmu</h3>
      <div className="review-grid">
        <div><h4>Tujuan yang kamu tulis</h4><blockquote>{p.purpose}</blockquote></div>
        <dl>
          <dt>Akun</dt><dd>{get('E01') ? (option('E01', 'required') ?? 'Dipakai, belum diatur') : 'Tidak ada login'}. Batas: {facts.get('Akun') ?? 'belum ditentukan'}.</dd>
          <dt>Lokasi data</dt><dd>{option('E21', 'location') ?? 'Tidak ada penyimpanan permanen'}. Batas: {facts.get('Batas data') ?? 'belum ditentukan'}.</dd>
          <dt>Jaringan</dt><dd>{caps.filter(needsNetwork).map((c) => c.name).join(', ') || 'Tidak ada kemampuan yang memerlukan jaringan'}{get('E18') ? `. Luring: ${option('E18', 'mode') ?? 'belum diatur'}` : ''}.</dd>
          <dt>Rute utama</dt><dd>{routes.length ? <ul>{routes.map((r) => <li key={r.component.id + r.action.id}>{r.from.name} → {r.to}</li>)}</ul> : 'Satu halaman tanpa perpindahan'}</dd>
          <dt>Isi halaman</dt><dd>{p.pageOrder.map((id) => `${p.pages[id]?.name}: ${activeComponents(p, id).length} bagian`).join('; ')}</dd>
          {custom.length > 0 && <><dt>Kemampuan khusus</dt><dd>{custom.map((c) => c.name).join(', ')}. Isinya hanya bisa dinilai olehmu.</dd></>}
        </dl>
      </div>
      <p className="hint">Pemeriksa otomatis membandingkan pilihan, bukan maksud kalimatmu.</p>
      <Check id="f-review" checked={p.reviewAck === now} onChange={(v) => dispatch({ op: 'review/ack', fingerprint: v ? now : null })}>Saya sudah memeriksa kesesuaian dengan tujuan</Check>
      {p.reviewAck !== null && p.reviewAck !== now && <p className="hint">Isi proyek berubah sejak centang terakhir, jadi perlu dicek lagi.</p>}
    </section>
  )
}
