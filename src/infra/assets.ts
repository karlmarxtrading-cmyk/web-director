import { ASSETS } from '../generated/assets.ts'
import type { AssetEntry } from '../generated/assets.ts'

const index = new Map(ASSETS.map((a) => [a.id, a]))
const local = new Map<string, string>()
const markUrl = () => resolve('assets/brand/mark.webp')
const resolve = (file: string): string => new URL(file, document.baseURI).href

export function asset(id: string): AssetEntry {
  const a = index.get(id)
  if (!a) throw new Error(`Aset tidak dikenal: ${id}`)
  return a
}
export const assetUrl = (id: string): string => local.get(id) ?? resolve(asset(id).file)

async function digest(b: ArrayBuffer): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('')
}

export interface PrepareState { done: number; total: number; failed: string[]; corrupt: string[] }

/** Memuat seluruh paket gambar ke memori dan mencocokkan sidik jarinya dengan manifest. */
export async function prepareOffline(onProgress: (s: PrepareState) => void): Promise<PrepareState> {
  const state: PrepareState = { done: 0, total: ASSETS.length + 1, failed: [], corrupt: [] }
  const queue = ASSETS.filter((a) => !local.has(a.id))
  state.done = ASSETS.length - queue.length
  const step = () => onProgress({ ...state, failed: [...state.failed] })
  const next = async (): Promise<void> => {
    for (let a = queue.shift(); a; a = queue.shift()) {
      try {
        const r = await fetch(resolve(a.file))
        if (!r.ok) throw new Error(String(r.status))
        const buf = await r.arrayBuffer()
        const sum = await digest(buf)
        if (sum === null ? buf.byteLength !== a.bytes : sum !== a.sha256) { state.corrupt.push(a.id.split('-')[0] ?? a.id); throw new Error('sidik') }
        local.set(a.id, URL.createObjectURL(new Blob([buf], { type: 'image/svg+xml' })))
        state.done++
      } catch { state.failed.push(a.title) }
      step()
    }
  }
  const mark = fetch(markUrl()).then((r) => { if (!r.ok) throw new Error(); state.done++ }).catch(() => { state.failed.push('Simbol UI/UX DIRECTOR') })
  await Promise.all([mark, ...Array.from({ length: 6 }, next)])
  state.failed.sort()
  step()
  return state
}
