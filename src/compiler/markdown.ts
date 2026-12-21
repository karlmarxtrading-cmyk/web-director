export type Block =
  | { t: 'h'; level: 2 | 3 | 4; text: string }
  /** Teks turunan yang bagian penggunanya sudah melewati inline(). */
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'table'; head: string[]; rows: string[][] }
  /** Teks bebas pengguna, selalu sebagai data literal. */
  | { t: 'literal'; label: string; text: string }

export const lf = (s: string): string => s.replace(/\r\n?/g, '\n')

/** Label pendek pengguna di dalam kalimat atau tabel. Tidak membentuk struktur, HTML atau tautan aktif. */
export function inline(s: string): string {
  return lf(s).trim().replace(/\s+/gu, ' ')
    .replace(/[\\`*_[\]<>|#~&]/g, '\\$&')
    .replace(/:\/\//g, '\\://')
    .replace(/www\./gi, (m) => `${m.slice(0, 3)}\\.`)
    .replace(/@/g, '\\@')
    .replace(/^([-+=])/, '\\$1')
    .replace(/^(\d+)([.)])/, '$1\\$2')
}

/** Pagar selalu lebih panjang dari rentetan backtick terpanjang di dalam isi. */
export function fence(text: string): string {
  const longest = (text.match(/`+/g) ?? []).reduce((a, b) => Math.max(a, b.length), 0)
  return '`'.repeat(Math.max(3, longest + 1))
}

export function render(blocks: readonly Block[]): string {
  const out = blocks.map((b) => {
    switch (b.t) {
      case 'h': return `${'#'.repeat(b.level)} ${b.text}`
      case 'p': return b.text
      case 'ul': return b.items.map((x) => `- ${x}`).join('\n')
      case 'table': return [`| ${b.head.join(' | ')} |`, `|${b.head.map(() => '---').join('|')}|`, ...b.rows.map((r) => `| ${r.map((c) => c || '-').join(' | ')} |`)].join('\n')
      case 'literal': {
        const text = lf(b.text)
        const f = fence(text)
        return `**${b.label}** (teks pengguna)\n\n${f}text\n${text}\n${f}`
      }
    }
  })
  return `${out.join('\n\n')}\n`
}
