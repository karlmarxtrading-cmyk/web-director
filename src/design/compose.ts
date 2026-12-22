import { drawSlot } from './draw.ts'
import { esc, rect, text } from './svg.ts'
import type { Composition, ExtraArea, LayoutNode, PlacedSlot, Rect, TemplateDef, Tokens, ViewName } from './types.ts'

export const VIEW_WIDTH: Record<ViewName, number> = { wide: 1440, narrow: 390 }
const FOOT = 44
const EXTRA_H: Record<ViewName, number> = { wide: 110, narrow: 84 }

export interface ComposeInput {
  template: TemplateDef
  tokens: Tokens
  view: ViewName
  /** Kunci area yang dikeluarkan. */
  removed?: readonly string[]
  extras?: readonly ExtraArea[]
}

export class GeometryError extends Error {}

const kids = (n: LayoutNode): LayoutNode[] | null => ('row' in n ? n.row : 'col' in n ? n.col : null)

/** Membuang area nonaktif dan menyisipkan area tambahan. Wadah kosong ikut hilang. */
function prune(n: LayoutNode, removed: ReadonlySet<string>, extras: readonly ExtraArea[], view: ViewName): LayoutNode | null {
  if ('slot' in n) {
    const before = extras.filter((e) => e.anchor === n.slot && e.position === 'before').map((e) => ({ slot: e.key, h: EXTRA_H[view] }))
    const after = extras.filter((e) => e.anchor === n.slot && e.position === 'after').map((e) => ({ slot: e.key, h: EXTRA_H[view] }))
    const self = removed.has(n.slot) ? [] : [{ slot: n.slot, h: n.h }]
    const all = [...before, ...self, ...after]
    if (all.length === 0) return null
    if (all.length === 1 && self.length === 1) return n
    return { col: all, gap: 16, ...(n.w === undefined ? {} : { w: n.w }) }
  }
  const list = (kids(n) ?? []).map((k) => prune(k, removed, extras, view)).filter((k): k is LayoutNode => k !== null)
  if (list.length === 0) return null
  const common = { ...(n.gap === undefined ? {} : { gap: n.gap }), ...(n.w === undefined ? {} : { w: n.w }) }
  return 'row' in n ? { row: list, ...common } : { col: list, ...common }
}

function rowWidths(nodes: LayoutNode[], w: number, gap: number): number[] {
  const total = nodes.reduce((a, k) => a + (k.w ?? 1), 0)
  const inner = w - gap * (nodes.length - 1)
  return nodes.map((k) => (inner * (k.w ?? 1)) / total)
}

function height(n: LayoutNode, w: number): number {
  if ('slot' in n) return n.h
  if ('row' in n) {
    const ws = rowWidths(n.row, w, n.gap ?? 0)
    return Math.max(...n.row.map((k, i) => height(k, ws[i] ?? 0)))
  }
  return n.col.reduce((a, k) => a + height(k, w), 0) + (n.gap ?? 0) * (n.col.length - 1)
}

/** Meletakkan node. Sisa tinggi baris diberikan ke anak terakhir agar tepi bawah sejajar. */
function place(n: LayoutNode, x: number, y: number, w: number, h: number, out: Map<string, Rect>): void {
  if ('slot' in n) {
    if (out.has(n.slot)) throw new GeometryError(`Area ganda: ${n.slot}`)
    out.set(n.slot, [x, y, w, h].map((v) => Math.round(v * 10) / 10) as Rect)
    return
  }
  const gap = n.gap ?? 0
  if ('row' in n) {
    const ws = rowWidths(n.row, w, gap)
    let cx = x
    n.row.forEach((k, i) => {
      place(k, cx, y, ws[i] ?? 0, h, out)
      cx += (ws[i] ?? 0) + gap
    })
    return
  }
  let cy = y
  n.col.forEach((k, i) => {
    const kh = i === n.col.length - 1 ? y + h - cy : height(k, w)
    place(k, x, cy, w, kh, out)
    cy += kh + gap
  })
}

/** Satu sumber geometri untuk gambar, hotspot dan deskripsi PRD. */
export function layout(input: Omit<ComposeInput, 'tokens'>): Composition {
  const { template, view } = input
  const removed = new Set(input.removed ?? [])
  const extras = input.extras ?? []
  const known = new Set(template.slots.map((s) => s.key))
  for (const e of extras) if (!known.has(e.anchor)) throw new GeometryError(`Jangkar area tidak dikenal: ${e.anchor}`)
  const W = VIEW_WIDTH[view]
  const pad = template.pad[view]
  const top = view === 'wide' ? 28 : 14
  const tree = prune(template[view], removed, extras, view)
  const rects = new Map<string, Rect>()
  let H = 320
  if (tree) {
    const innerH = height(tree, W - pad * 2)
    place(tree, pad, top, W - pad * 2, innerH, rects)
    H = Math.ceil(top + innerH + 20 + FOOT)
  }
  const names = new Map<string, string>([...template.slots.map((s): [string, string] => [s.key, s.name]), ...extras.map((e): [string, string] => [e.key, e.name])])
  const slots: PlacedSlot[] = [...rects].map(([key, r], i) => {
    const name = names.get(key)
    if (name === undefined) throw new GeometryError(`Area tanpa definisi: ${key}`)
    if (r[2] <= 0 || r[3] <= 0 || r[0] < 0 || r[0] + r[2] > W + 0.5) throw new GeometryError(`Batas area tidak sah: ${key}`)
    return { key, name, number: i + 1, rect: r }
  })
  return { view, viewBox: [0, 0, W, H], slots }
}

export function compose(input: ComposeInput): Composition & { svg: string } {
  const { template, tokens: t, view } = input
  const c = layout(input)
  const [, , W, H] = c.viewBox
  const specs = new Map(template.slots.map((s) => [s.key, s.draw]))
  const groups = c.slots.map((s) => {
    const spec = specs.get(s.key)
    const [x, y, w, h] = s.rect
    const art = spec
      ? drawSlot(spec, s.rect, t, view)
      : rect(x, y, w, h, t.accent, t.radius, t.ink, 2) + text(x + 18, y + 24, 'Area tambahan', { size: 13, fill: t.onAccent, font: t.fontBody, max: w - 36 }) + text(x + 18, y + h / 2 + 14, s.name, { size: view === 'wide' ? 22 : 17, fill: t.onAccent, font: t.fontHead, weight: 700, max: w - 36 })
    return `<g id="${esc(s.key.replace(/[^a-zA-Z0-9.-]/g, '-'))}">${art}</g>`
  }).join('')
  const foot = text(W / 2, H - 16, 'Contoh · semua teks dan angka ilustratif', { size: view === 'wide' ? 14 : 12, fill: t.muted, font: t.fontBody, anchor: 'middle' })
  return { ...c, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${rect(0, 0, W, H, t.canvas)}${groups}${foot}</svg>` }
}

/** Skala dan offset gambar dengan rasio dipertahankan di dalam wadah. */
export function mapRect(r: Rect, viewBox: readonly [number, number, number, number], boxW: number, boxH: number): Rect {
  const [vx, vy, vw, vh] = viewBox
  const k = Math.min(boxW / vw, boxH / vh)
  const ox = (boxW - vw * k) / 2
  const oy = (boxH - vh * k) / 2
  return [ox + (r[0] - vx) * k, oy + (r[1] - vy) * k, r[2] * k, r[3] * k]
}
