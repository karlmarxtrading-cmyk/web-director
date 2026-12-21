/**
 * Perilaku bacaan. Berdiri sendiri: tidak mengimpor editor dan tidak menyentuh model proyek.
 * Tanpa skrip ini, elemen details bawaan browser tetap membuka seluruh materi.
 */
const $ = <T extends HTMLElement>(id: string): T | null => document.getElementById(id) as T | null

interface Panel { button: HTMLButtonElement; body: HTMLElement; set(open: boolean): void; readonly open: boolean }

function makePanel(button: HTMLButtonElement, body: HTMLElement, label: (open: boolean) => void): Panel {
  button.type = 'button'
  button.setAttribute('aria-controls', body.id)
  const panel: Panel = {
    button, body,
    get open() { return button.getAttribute('aria-expanded') === 'true' },
    set(open) {
      // Fokus dipindahkan lebih dahulu agar tidak hilang bersama isi yang disembunyikan.
      if (!open && body.contains(document.activeElement)) button.focus()
      button.setAttribute('aria-expanded', String(open))
      if (open) body.removeAttribute('hidden')
      else body.setAttribute('hidden', 'until-found')
      label(open)
    },
  }
  body.addEventListener('beforematch', () => panel.set(true))
  return panel
}

const sign = (open: boolean) => (open ? '−' : '+')

function start(): void {
  const root = $('metodologi')
  const main = $<HTMLDetailsElement>('panel-metodologi')
  const mainBody = main?.querySelector<HTMLElement>('.reading-body')
  const actions = root?.querySelector('.reading-actions')
  if (!root || !main || !mainBody || !actions) return

  const toggle = document.createElement('button')
  toggle.className = 'button reading-toggle'
  toggle.id = 'tombol-metodologi'
  mainBody.id = 'isi-metodologi'
  const mainPanel = makePanel(toggle, mainBody, (open) => { const s = document.createElement('span'); s.ariaHidden = 'true'; s.textContent = `${sign(open)} `; toggle.replaceChildren(s, `${open ? 'Tutup' : 'Buka'} metodologi`) })
  actions.prepend(toggle)
  main.replaceWith(mainBody)

  const chapters = new Map<string, Panel>()
  for (const d of mainBody.querySelectorAll<HTMLDetailsElement>('details.chapter')) {
    const heading = d.querySelector('h3')
    const body = d.querySelector<HTMLElement>('.chapter-body')
    if (!heading || !body) continue
    const id = d.id
    const no = heading.querySelector('.chapter-no')?.textContent
    const title = heading.querySelector('.chapter-title')?.textContent ?? ''
    const section = document.createElement('section')
    section.className = 'chapter'
    section.id = id
    body.id = `${id}-isi`
    const button = document.createElement('button')
    const icon = document.createElement('span')
    icon.className = 'chapter-sign'
    icon.ariaHidden = 'true'
    button.append(...heading.childNodes, icon)
    heading.append(button)
    section.append(heading, body)
    d.replaceWith(section)
    const panel = makePanel(button, body, (open) => {
      icon.textContent = sign(open)
      button.setAttribute('aria-label', `${open ? 'Tutup' : 'Buka'} ${no ? `bab ${no}, ` : ''}${title}`)
    })
    panel.set(false)
    chapters.set(id, panel)
    button.addEventListener('click', () => {
      panel.set(!panel.open)
      if (!panel.open) leaveHash(id)
    })
  }
  mainPanel.set(false)

  /** Hash bagian yang ditutup diganti ke induk tanpa entri riwayat baru. */
  function leaveHash(id: string): void {
    if (location.hash === `#${id}`) history.replaceState(history.state, '', '#metodologi')
  }
  toggle.addEventListener('click', () => {
    mainPanel.set(!mainPanel.open)
    const h = location.hash.slice(1)
    if (!mainPanel.open && (chapters.has(h) || h === 'daftar-bab')) leaveHash(h)
  })

  const tools = $('chapter-tools')
  for (const [label, open] of [['Buka semua bab', true], ['Tutup semua bab', false]] as const) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'button quiet'
    b.textContent = label
    b.addEventListener('click', () => { for (const p of chapters.values()) p.set(open) })
    tools?.append(b)
  }

  for (const figure of mainBody.querySelectorAll<HTMLElement>('figure.sample')) {
    const code = figure.querySelector('code')
    if (!code) continue
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'button quiet'
    b.textContent = 'Salin contoh'
    const note = document.createElement('span')
    note.setAttribute('role', 'status')
    b.addEventListener('click', () => {
      const manual = () => {
        const range = document.createRange()
        range.selectNodeContents(code)
        const s = getSelection()
        s?.removeAllRanges()
        s?.addRange(range)
        note.textContent = 'Salin otomatis ditolak. Teks sudah dipilih, tekan Ctrl+C atau tahan untuk menyalin.'
      }
      if (!navigator.clipboard) { manual(); return }
      navigator.clipboard.writeText(code.textContent ?? '').then(() => { note.textContent = 'Contoh disalin.' }, manual)
    })
    const bar = document.createElement('figcaption')
    bar.append(b, note)
    figure.prepend(bar)
  }

  function show(id: string): void {
    if (id === 'metodologi') { focusOn($('judul-metodologi')); return }
    if (id === 'tujuan') { focusOn($('judul-tujuan') ?? $('tujuan')); return }
    const chapter = chapters.get(id)
    if (!chapter && id !== 'daftar-bab') return
    mainPanel.set(true)
    if (chapter) { chapter.set(true); focusOn(chapter.button); return }
    const index = $<HTMLDetailsElement>('daftar-bab')
    if (index) index.open = true
    focusOn(index?.querySelector('summary') ?? null)
  }
  function focusOn(el: HTMLElement | null): void {
    if (!el) return
    el.focus({ preventScroll: true })
    el.scrollIntoView({ block: 'start' })
  }
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]')
    const id = a?.getAttribute('href')?.slice(1)
    // Tautan ke hash yang sama tidak memicu hashchange.
    if (id && location.hash === `#${id}`) { e.preventDefault(); show(id) }
  })
  addEventListener('hashchange', () => show(location.hash.slice(1)))
  if (location.hash.length > 1) {
    const go = () => show(location.hash.slice(1))
    go()
    // Browser menggulir ke jangkar saat halaman selesai dimuat dan melepas fokus, jadi tujuan dipulihkan sesudahnya.
    if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(go, 0), { once: true })
  }
  document.documentElement.dataset['reading'] = 'ready'
}

start()
