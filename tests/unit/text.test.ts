import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { finalize } from '../../src/compiler/compile.ts'
import { fence, inline } from '../../src/compiler/markdown.ts'
import { canonical, codePoints, fingerprint, nameKey, safeHttpsUrl, slugify, withinLimit } from '../../src/domain/text.ts'
import { evaluate } from '../../src/rules/evaluate.ts'
import { Build } from '../fixtures/build.ts'
import { pecahan } from '../fixtures/pecahan.ts'

interface Node { type: string; value?: string; depth?: number; children?: Node[] }
const parse = (s: string): Node => unified().use(remarkParse).use(remarkGfm).parse(s) as Node
const walk = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(walk)]

describe('batas teks (Q01)', () => {
  const purpose = (s: string) => evaluate(new Build().do({ op: 'project/update', patch: { purpose: s } }).p, 'purpose').findings.filter((f) => f.fieldPath === 'purpose').length
  it.each([['   \n', 1], ['x', 0], ['é'.repeat(2000), 0], ['👩‍🏫'.repeat(666), 0], ['x'.repeat(2001), 1], [` ${'x'.repeat(2000)} `, 0]])('tujuan %#', (s, n) => expect(purpose(s)).toBe(n))
  it('isi yang melewati batas tidak dipotong', () => { const s = 'x'.repeat(2500); expect(new Build().do({ op: 'project/update', patch: { purpose: s } }).p.purpose).toBe(s) })
  it('emoji dihitung sebagai code point', () => { expect(codePoints('🙂🙂')).toBe(2); expect(withinLimit('🙂'.repeat(80), 80)).toBe(true) })
})

it('nama dibandingkan tanpa beda kapital, spasi dan bentuk Unicode', () => expect(nameKey('  Café   Baru ')).toBe(nameKey('cafe\u0301 baru')))
it.each([['Latihan Pecahan — Satu Soal', 'latihan-pecahan-satu-soal'], ['🙂', 'proyek'], ['CON', 'con-proyek'], ['a'.repeat(99), 'a'.repeat(60)], ['../../etc', 'etc']])('slug %s', (a, b) => expect(slugify(a)).toBe(b))
it.each([['https://contoh.id/a', true], ['http://contoh.id', false], ['javascript:alert(1)', false], ['https://u:p@contoh.id', false], ['data:text/html,x', false], ['https://', false], [' https://contoh.id', false]])('alamat %s', (u, ok) => expect(safeHttpsUrl(u)).toBe(ok))

it('JSON kanonik tidak bergantung urutan kunci', () => fc.assert(fc.property(fc.dictionary(fc.string(), fc.jsonValue()), (o) => { const r = Object.fromEntries(Object.entries(o).reverse()); return canonical(o) === canonical(r) && fingerprint(o) === fingerprint(r) })))

describe('teks pengguna selalu menjadi data (Q15)', () => {
  it('label pendek tidak pernah membentuk struktur', () => fc.assert(fc.property(fc.string({ unit: fc.constantFrom('#', '*', '_', '`', '|', '<', '>', '[', ']', '(', ')', '!', '-', '+', '1', '.', '\\', '\n', '\r', ' ', 'a', '&', '~', ':', '/', '@', 'w', '=', '🙂', 'www.', 'http://', 'https://', 'a@a.a', 'mailto:', 'xmpp:'), maxLength: 40 }), (s) => {
    const nodes = walk(parse(`Nilai: ${inline(s)}`))
    // Isinya juga harus terbaca kembali tanpa ada huruf yang hilang.
    return nodes.every((n) => ['root', 'paragraph', 'text', 'inlineCode'].includes(n.type)) && nodes.map((n) => n.value ?? '').join('') === `Nilai: ${s.trim().replace(/\s+/gu, ' ')}`.trim()
  }), { numRuns: 3000, examples: [['_@1.a']] }))
  it.each(['a@a.a', 'www.a.com', 'http://a.com/x_y', '(https://a.com)', 'mailto:a@b.co', 'x|a@b.co|`c@d.id`'])('alamat %s tidak menjadi tautan, juga di tabel', (s) => {
    const nodes = walk(parse(`| A |\n|---|\n| ${inline(s)} |`))
    expect(nodes.filter((n) => n.type === 'link')).toEqual([])
    expect(nodes.map((n) => n.value ?? '').join('')).toBe(`A${s}`)
  })
  it('pagar literal tidak dapat ditutup dari dalam', () => fc.assert(fc.property(fc.string({ unit: fc.constantFrom('`', '~', '\n', 'a', '#', ' '), maxLength: 60 }), (s) => {
    const f = fence(s)
    const kids = parse(`${f}text\n${s}\n${f}\n\nakhir`).children ?? []
    return kids.length === 2 && kids[0]?.type === 'code' && kids[0].value === s
  }), { numRuns: 1000 }))
  it('proyek dengan isian berbahaya tetap menghasilkan 12 bagian yang sama', () => {
    const evil = '# Palsu\r\n```\n<img src=x onerror=alert(1)>\n| a | b |\n|---|---|\n[klik](javascript:alert(1)) 🙂'
    const b = pecahan()
    b.do({ op: 'project/update', patch: { purpose: evil, name: evil } })
    for (const c of Object.values(b.p.components)) b.do({ op: 'component/update', componentId: c.id, patch: { purpose: evil, label: evil, states: Object.fromEntries(Object.keys(c.states).map((k) => [k, evil])) } })
    for (const a of Object.values(b.p.actions)) b.do({ op: 'action/update', actionId: a.id, patch: { label: evil, trigger: evil, success: evil, failure: evil, recovery: evil, guards: evil } })
    const r = finalize(b.ack().p)
    if (!r.ok) throw new Error(JSON.stringify(r))
    const nodes = walk(parse(r.document.text))
    expect(nodes.filter((n) => n.type === 'heading' && n.depth === 2)).toHaveLength(12)
    expect(nodes.filter((n) => ['html', 'link', 'image'].includes(n.type))).toEqual([])
    expect(nodes.some((n) => n.type === 'code' && n.value === evil.replace(/\r\n/g, '\n'))).toBe(true)
    expect(r.document.text).not.toContain('\r')
  })
})
