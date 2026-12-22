import type { FileExporter } from '../domain/ports.ts'

export const PRD_TYPE = 'text/markdown;charset=utf-8'

export const blobExporter: FileExporter = {
  save(name, text, type) {
    try {
      const url = URL.createObjectURL(new Blob([text], { type }))
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.rel = 'noopener'
      document.body.append(a)
      a.click()
      a.remove()
      // Browser diberi waktu membaca objek sebelum alamatnya dicabut.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      return { ok: true }
    } catch (e) {
      return { ok: false, reason: (e as Error).message }
    }
  },
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
