import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const textOf = (n) => (n.value ?? (n.type === 'break' ? '\n' : (n.children ?? []).map(textOf).join('')))
export const pad = (n) => String(n).padStart(2, '0')

/** Parser membaca naskah sebagai pohon. Heading turun dua tingkat lalu bab dipisah dari pohon, bukan dari teks. */
export function parseReading(source) {
  const a = source.indexOf('<!-- READING-START -->')
  const b = source.indexOf('<!-- READING-END -->')
  if (a < 0 || b < a) throw new Error('Penanda naskah tidak lengkap')
  const tree = unified().use(remarkParse).use(remarkGfm).parse(source.slice(a + 22, b))
  const doc = { title: '', subtitle: '', preface: [], chapters: [], closing: null }
  let bucket = doc.preface
  for (const n of tree.children) {
    if (n.type === 'thematicBreak') continue
    if (n.type === 'heading') {
      n.depth -= 2
      const t = textOf(n)
      if (n.depth === 1) { doc.title = t; continue }
      if (n.depth === 2) {
        const m = /^(\d+)\. (.+)$/.exec(t)
        if (m) {
          const ch = { no: Number(m[1]), id: `bab-${pad(m[1])}`, title: m[2], nodes: [] }
          doc.chapters.push(ch)
          bucket = ch.nodes
        } else if (doc.chapters.length === 0) doc.subtitle = t
        else { doc.closing = { id: 'penutup-metodologi', title: t, nodes: [] }; bucket = doc.closing.nodes }
        continue
      }
    }
    bucket.push(n)
  }
  return doc
}

export function renderNodes(nodes, ctx) {
  const all = (list) => list.map(one).join('')
  const one = (n) => {
    switch (n.type) {
      case 'text': return esc(n.value)
      case 'strong': return `<strong>${all(n.children)}</strong>`
      case 'emphasis': return `<em>${all(n.children)}</em>`
      case 'delete': return `<del>${all(n.children)}</del>`
      case 'inlineCode': return `<code>${esc(n.value)}</code>`
      case 'break': return '<br>'
      case 'paragraph': return `<p>${all(n.children)}</p>`
      case 'blockquote': return `<blockquote>${all(n.children)}</blockquote>`
      case 'heading': { const l = n.depth + ctx.shift; return `<h${l}>${all(n.children)}</h${l}>` }
      case 'code': return `<figure class="sample"><pre tabindex="0" aria-label="Contoh ${esc(n.lang ?? 'teks')}"><code>${esc(n.value)}</code></pre></figure>`
      case 'list': { const tag = n.ordered ? 'ol' : 'ul'; const start = n.ordered && n.start > 1 ? ` start="${n.start}"` : ''; return `<${tag}${start}>${all(n.children)}</${tag}>` }
      case 'listItem': {
        const body = n.children.length === 1 && n.children[0].type === 'paragraph' ? all(n.children[0].children) : all(n.children)
        return typeof n.checked === 'boolean' ? `<li class="check"><span aria-hidden="true">☐</span> ${body}</li>` : `<li>${body}</li>`
      }
      case 'table': {
        const [head, ...rows] = n.children
        const labels = head.children.map(textOf)
        const cell = (c, i) => `<td data-label="${esc(labels[i] ?? '')}"><span>${ctx.cell?.(c, i, one) ?? all(c.children)}</span></td>`
        return `<table><thead><tr>${head.children.map((c) => `<th scope="col">${all(c.children)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.children.map(cell).join('')}</tr>`).join('')}</tbody></table>`
      }
      default: throw new Error(`Simpul naskah tidak didukung: ${n.type}`)
    }
  }
  return all(nodes)
}

const INTRO = 'Bagaimana mengubah ide menjadi pekerjaan yang bisa diuji? Ikuti contoh seorang guru yang perlu membedakan jawaban benar pada percobaan pertama dari keberhasilan setelah mencoba lagi. Buka bab yang kamu butuhkan atau langsung susun PRD.'

/** HTML statis yang tetap dapat dibuka tanpa JavaScript lewat details bawaan browser. */
export function renderReading(doc) {
  const first = doc.chapters[0].no
  const last = doc.chapters.at(-1).no
  const mapCell = (c, i) => {
    const m = i === 0 ? /^(\d+)–(\d+) · /.exec(textOf(c)) : null
    if (!m) return null
    if (Number(m[1]) < first || Number(m[2]) > last) throw new Error('Peta isi menunjuk bab yang tidak ada')
    return `<a href="#bab-${pad(m[1])}">${esc(textOf(c))}</a>`
  }
  const foot = (next) => `<div class="chapter-end"><a href="#daftar-bab">Daftar bab</a>${next ? `<a href="#${next.id}">Bab berikutnya</a>` : ''}<a href="#tujuan">Langsung susun PRD</a></div>`
  const panel = (ch, next, label) => `<details class="chapter" id="${ch.id}"><summary><h3>${label}<span class="chapter-title">${esc(ch.title)}</span></h3></summary><div class="chapter-body">${renderNodes(ch.nodes, { shift: 1 })}${foot(next)}</div></details>`
  const all = [...doc.chapters, doc.closing]
  return `<section id="metodologi" class="reading" aria-labelledby="judul-metodologi">
<h2 id="judul-metodologi" tabindex="-1">${esc(doc.title)}</h2>
<p class="reading-intro">${INTRO}</p>
<div class="reading-actions"><details id="panel-metodologi"><summary class="button"><span aria-hidden="true">+ </span>Buka metodologi</summary><div class="reading-body">
<p class="reading-subtitle">${esc(doc.subtitle)}</p>
<div class="reading-preface">${renderNodes(doc.preface, { shift: 0, cell: mapCell })}</div>
<div class="chapter-tools" id="chapter-tools"></div>
<details class="chapter-index" id="daftar-bab"><summary>Daftar bab</summary><ol>${doc.chapters.map((c) => `<li><a href="#${c.id}">${esc(c.title)}</a></li>`).join('')}</ol><p><a href="#${doc.closing.id}">${esc(doc.closing.title)}</a></p></details>
${all.map((c, i) => panel(c, all[i + 1], c.no ? `<span class="chapter-no">${c.no}</span> ` : '')).join('\n')}
</div></details>
<a class="skip-reading" href="#tujuan">Langsung susun PRD ↓</a><span id="reading-resume"></span></div>
</section>`
}
