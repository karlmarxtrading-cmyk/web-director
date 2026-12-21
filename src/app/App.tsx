import { Fragment, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { pageProgress } from '../domain/project.ts'
import type { Finding } from '../domain/types.ts'
import { Dialogs, OpenList, RestoreFile } from '../features/Dialogs.tsx'
import { Engines } from '../features/Engines.tsx'
import { Pages, addPage } from '../features/Pages.tsx'
import { Picture } from '../features/Picture.tsx'
import { Problems } from '../features/Problems.tsx'
import { ProjectBar } from '../features/ProjectBar.tsx'
import { Purpose } from '../features/Purpose.tsx'
import { Result } from '../features/Result.tsx'
import { Review } from '../features/Review.tsx'
import { findingsFor, finishEngines, finishPurpose, finishUi, flush, newProject, notify, uiStale, useWork } from './store.ts'
import { focusElement, goTo, setUi, useUi } from './ui.ts'

type Step = 'purpose' | 'pages' | 'engines'
const after = (f: () => void) => requestAnimationFrame(() => requestAnimationFrame(f))

function useStep(): Step {
  return useWork((s) => (!s.project.purposeDone ? 'purpose' : s.project.uiPassed === null || uiStale(s.project) ? 'pages' : 'engines'))
}

/** Tautan tahap yang masih terkunci menuju prasyarat pertama dengan keterangan. */
function visit(id: string): void {
  const { project: p, document: d } = useWork.getState()
  const target = id === 'halaman' && !p.purposeDone ? ['f-purpose', 'Tulis tujuan lalu tekan Lanjut untuk membuka Halaman.']
    : id === 'engine' && p.uiPassed === null ? [p.purposeDone ? 'judul-halaman' : 'f-purpose', p.purposeDone ? 'Selesaikan halaman dahulu untuk membuka Engine.' : 'Tulis tujuan dahulu.']
      : id === 'hasil' && !d ? [p.uiPassed !== null ? 'judul-engine' : p.purposeDone ? 'judul-halaman' : 'f-purpose', 'Hasil muncul setelah pemeriksaan terakhir lolos.']
        : [`judul-${id}`, '']
  if (target[1]) notify(target[1])
  after(() => focusElement(target[0] ?? 'judul-tujuan'))
}

function Resume() {
  const host = document.getElementById('reading-resume')
  const boot = useWork((s) => s.boot)
  const heads = useWork((s) => s.heads)
  const last = useUi((s) => s.lastFocus)
  const project = useWork((s) => s.project)
  if (!host) return null
  const active = boot === 'ready' && project.revision > 0
  const back = () => {
    if (last?.projectId === project.id && focusElement(last.fieldId)) return
    if (last?.projectId === project.id && last.entityId) goTo(project, last.entityId, last.fieldId.slice(3 + last.entityId.length))
    else after(() => focusElement(project.uiPassed ? 'judul-engine' : project.purposeDone ? 'judul-halaman' : 'judul-tujuan'))
  }
  return createPortal(
    active ? <button type="button" className="button quiet" onClick={back}>Kembali ke pekerjaan saya</button>
      : boot === 'choose' && heads.length > 0 ? <button type="button" className="button quiet" onClick={() => after(() => focusElement('judul-lanjut'))}>Lanjutkan proyek</button> : null, host)
}

function Bar({ step, findings }: { step: Step; findings: Finding[] }) {
  const project = useWork((s) => s.project)
  const status = useWork((s) => s.exportStatus)
  const open = useUi((s) => s.openPages)
  const [visible, setVisible] = useState(false)
  const [compact, setCompact] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const editor = document.getElementById('editor')
    if (!editor || typeof IntersectionObserver === 'undefined') { setVisible(true); return }
    // Bilah hanya tampil ketika wilayah kerja sudah mengisi bagian tengah layar.
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { rootMargin: '-45% 0px -45% 0px' })
    io.observe(editor)
    // Pada layar pendek kolom tujuan bisa diisi tanpa menggulir, jadi bilah juga tampil saat fokus masuk.
    const focus = () => setVisible(true)
    editor.addEventListener('focusin', focus)
    return () => { io.disconnect(); editor.removeEventListener('focusin', focus) }
  }, [])
  useEffect(() => {
    const v = window.visualViewport
    if (!v) return
    const full = Math.max(window.innerHeight, v.height)
    const on = () => {
      const typing = document.activeElement?.matches('input, textarea') ?? false
      const small = typing && v.height < full * 0.75 && v.scale < 1.1
      setCompact(small)
      if (small) document.activeElement?.scrollIntoView({ block: 'center' })
    }
    v.addEventListener('resize', on)
    return () => v.removeEventListener('resize', on)
  }, [])
  useLayoutEffect(() => {
    const el = bar.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--bar', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [visible])
  const must = findings.filter((f) => f.severity !== 'suggest').length
  const current = [...open].reverse().find((id) => project.pages[id])
  const index = current ? project.pageOrder.indexOf(current) : -1
  const progress = current ? pageProgress(project, current) : null
  const text = step === 'purpose' ? 'Mulai dari tujuan' : step === 'engines' ? `${project.pageOrder.length} halaman siap` : index >= 0 ? `Halaman ${index + 1} dari ${project.pageOrder.length} · ${progress ? `${progress.done}/${progress.total} bagian lengkap` : 'Pilih desain'}` : `${project.pageOrder.length} halaman`
  const label = step === 'purpose' ? 'Lanjut' : step === 'pages' ? (project.uiPassed === null ? 'Selesai UI' : 'Periksa ulang UI') : 'Selesai engine'
  const busy = status === 'checking' || status === 'building'
  const show = (list: Finding[], id: string) => { if (list.length) { setUi({ problems: step }); after(() => focusElement(id)) } else setUi({ problems: 'none' }) }
  const go = async () => {
    if (step === 'purpose') {
      const list = finishPurpose()
      if (list.length) { setUi({ problems: 'purpose' }); after(() => focusElement('f-purpose')); return }
      setUi({ problems: 'none' })
      if (useWork.getState().project.pageOrder.length === 0) addPage(null)
      else after(() => focusElement('judul-halaman'))
      return
    }
    if (step === 'pages') {
      const list = await finishUi()
      show(list, 'masalah-halaman')
      if (!list.length) after(() => focusElement('judul-engine'))
      return
    }
    const list = await finishEngines()
    show(list, 'masalah-engine')
    if (!list.length && useWork.getState().exportStatus === 'available') after(() => focusElement('judul-hasil'))
  }
  if (!visible) return null
  return (
    <div className={`bottom-bar${compact ? ' compact' : ''}`} ref={bar} role="region" aria-label="Langkah berikutnya">
      <p>{text}</p>
      {must > 0 && step !== 'purpose' && <button type="button" className="text-button" onClick={() => show(findings, `masalah-${step === 'pages' ? 'halaman' : 'engine'}`)}>Lihat masalah ({must})</button>}
      <button type="button" className="button primary" disabled={busy} onClick={() => void go()}>{busy ? 'Memeriksa…' : label}</button>
    </div>
  )
}

export function App() {
  const boot = useWork((s) => s.boot)
  const project = useWork((s) => s.project)
  const broken = useWork((s) => s.brokenAssets)
  const result = useWork((s) => s.document !== null)
  const problems = useUi((s) => s.problems)
  const step = useStep()
  const settled = useDeferredValue(project)
  const findings = useMemo(() => (settled.purposeDone ? findingsFor(settled, step === 'engines' ? 'engines' : 'pages', broken) : []), [settled, step, broken])

  useEffect(() => {
    const on = () => { const id = location.hash.slice(1); if (['halaman', 'engine', 'hasil'].includes(id)) visit(id) }
    const click = (e: MouseEvent) => { const id = (e.target as Element | null)?.closest?.('a[href^="#"]')?.getAttribute('href')?.slice(1); if (id && location.hash === `#${id}`) on() }
    const hidden = () => { if (document.visibilityState === 'hidden') void flush() }
    const blur = () => void flush()
    const focus = (e: FocusEvent) => {
      const el = e.target as HTMLElement
      if (!el.id.startsWith('f-') || !el.closest('#editor')) return
      const p = useWork.getState().project
      const owner = [p.actions, p.components, p.capabilities, p.dataSources, p.pages].flatMap((x) => Object.keys(x)).find((id) => el.id.startsWith(`f-${id}-`))
      setUi({ lastFocus: { projectId: p.id, fieldId: el.id, entityId: owner ?? '' } })
    }
    addEventListener('hashchange', on)
    document.addEventListener('click', click)
    document.addEventListener('visibilitychange', hidden)
    document.addEventListener('focusout', blur)
    document.addEventListener('focusin', focus)
    on()
    return () => { removeEventListener('hashchange', on); document.removeEventListener('click', click); document.removeEventListener('visibilitychange', hidden); document.removeEventListener('focusout', blur); document.removeEventListener('focusin', focus) }
  }, [])

  if (boot === 'choose') {
    return <>
      <Resume />
      <section id="tujuan" className="stage hero"><div className="hero-text">
        <h2 id="judul-tujuan" tabIndex={-1}>Aplikasi apa yang ingin kamu buat?</h2>
        <h3 id="judul-lanjut" tabIndex={-1}>Lanjutkan proyek</h3>
        <OpenList />
        <button type="button" className="button" onClick={() => { newProject(); after(() => focusElement('f-purpose')) }}>Buat proyek baru</button>
        <details className="more"><summary>Punya berkas cadangan?</summary><RestoreFile /></details>
      </div><div className="hero-art"><Picture id="hero-studio" eager /></div></section>
    </>
  }
  const enginesOpen = project.uiPassed !== null
  const stale = uiStale(project)
  return <>
    <Resume />
    <section id="tujuan" className={`stage hero${project.purposeDone ? ' small' : ''}`} aria-labelledby="judul-tujuan">
      <div className="hero-text">
        <h2 id="judul-tujuan" tabIndex={-1}>Aplikasi apa yang ingin kamu buat?</h2>
        <Purpose />
      </div>
      {!project.purposeDone && <div className="hero-art"><Picture id="hero-studio" eager /></div>}
      <div className="hero-bar"><ProjectBar />
        <nav className="steps" aria-label="Tahap">
          {([['tujuan', 'Tujuan', true], ['halaman', 'Halaman', project.purposeDone], ['engine', 'Engine', enginesOpen], ['hasil', 'Hasil', result]] as const).map(([id, l, ready], i) => <Fragment key={id}>{i > 0 && <span aria-hidden="true">·</span>}<a href={`#${id}`} className={ready ? '' : 'locked'}>{l}{!ready && <span className="sr"> (belum terbuka)</span>}</a></Fragment>)}
        </nav>
      </div>
    </section>
    {project.purposeDone && <Pages />}
    {project.purposeDone && step === 'pages' && problems !== 'none' && <Problems findings={findings} id="masalah-halaman" />}
    {enginesOpen && <>
      {stale && <p className="alert">Halaman berubah sejak pemeriksaan terakhir. Pilihan engine tetap tersimpan. Tekan “Periksa ulang UI” untuk melanjutkan.</p>}
      <Engines findings={step === 'engines' ? findings.filter((f) => f.stage === 'engines') : []} />
      {!stale && <Review />}
      {!stale && problems === 'engines' && <Problems findings={findings} id="masalah-engine" />}
    </>}
    <Result />
    <Bar step={step} findings={findings} />
    <Dialogs />
  </>
}
