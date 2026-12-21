import type { Density, Device, ProfileId, TaskTag, TemplateDef } from '../design/types.ts'

export interface RankQuery { task: TaskTag | null; density: Density | null; device: Device | null; profile: ProfileId | null }
export interface Ranked { template: TemplateDef; score: number; reasons: string[] }

export const TASK_LABEL: Record<TaskTag, string> = {
  memperkenalkan: 'memperkenalkan produk', masuk: 'masuk dan orientasi', ringkasan: 'melihat ringkasan', koleksi: 'mencari koleksi', detail: 'membaca detail', latihan: 'mengerjakan latihan',
  data: 'mengelola data', mengisi: 'mengisi data', pekerjaan: 'mengelola pekerjaan', konten: 'membuat konten', meninjau: 'meninjau hasil', preferensi: 'mengatur preferensi',
}
export const DEVICE_LABEL: Record<Device, string> = { ponsel: 'ponsel', desktop: 'layar lebar' }

/** Skor relevansi 4/2/2/1. Dimensi kosong diabaikan. Seri diurutkan menurut ID. */
export function rankTemplates(q: RankQuery, list: readonly TemplateDef[]): Ranked[] {
  const scored = list.map((template): Ranked => {
    const reasons: string[] = []
    let score = 0
    if (q.task && template.task === q.task) { score += 4; reasons.push(TASK_LABEL[q.task]) }
    if (q.density && template.density === q.density) { score += 2; reasons.push(`kepadatan ${q.density}`) }
    if (q.device && template.device[0] === q.device) { score += 2; reasons.push(DEVICE_LABEL[q.device]) }
    if (q.profile && template.profile === q.profile) { score += 1; reasons.push('gaya yang dipilih') }
    return { template, score, reasons }
  })
  if (!q.task && !q.density && !q.device && !q.profile) return scored
  return scored.sort((a, b) => b.score - a.score || (a.template.id < b.template.id ? -1 : 1))
}
export const rankReason = (r: Ranked): string => (r.reasons.length === 0 ? '' : `Cocok untuk ${r.reasons.length === 1 ? r.reasons[0] : `${r.reasons.slice(0, -1).join(', ')} dan ${r.reasons[r.reasons.length - 1]}`}`)
