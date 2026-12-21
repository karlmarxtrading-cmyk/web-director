export type ComponentKind = 'card' | 'nav' | 'button' | 'form' | 'list' | 'chart' | 'dialog' | 'media' | 'toolbar'
export type ViewName = 'wide' | 'narrow'
export type Rect = [x: number, y: number, w: number, h: number]

/** Token konkret aplikasi target. Semua warna heksadesimal enam digit. */
export interface Tokens {
  canvas: string
  surface: string
  ink: string
  muted: string
  line: string
  primary: string
  onPrimary: string
  accent: string
  onAccent: string
  fontHead: string
  fontBody: string
  bodySize: number
  headSize: number
  notationSize: number
  space: number
  radius: number
  maxWidth: number
  elevation: 'none' | 'tipis' | 'sedang'
  motionMs: number
  /** 'image' berarti teks diletakkan di atas gambar dan kontras harus ditinjau manual. */
  textBackground: 'solid' | 'image'
}

export type ProfileId = 'editorial' | 'terminal' | 'matematika' | 'personal' | 'operasional' | 'kreatif'
export type Density = 'lapang' | 'sedang' | 'padat'
export type Device = 'ponsel' | 'desktop'
export type TaskTag =
  | 'memperkenalkan' | 'masuk' | 'ringkasan' | 'koleksi' | 'detail' | 'latihan'
  | 'data' | 'mengisi' | 'pekerjaan' | 'konten' | 'meninjau' | 'preferensi'

export type DrawSpec =
  | { d: 'nav'; brand: string; items: string[]; cta?: string }
  | { d: 'scene'; v: SceneName; caption?: string }
  | { d: 'hero'; eyebrow?: string; title: string; sub?: string; center?: boolean }
  | { d: 'buttons'; labels: string[]; quiet?: boolean }
  | { d: 'metric'; label: string; value: string; delta: string }
  | { d: 'line'; title: string; unit: string; values: number[]; labels: string[] }
  | { d: 'bars'; title: string; unit: string; values: number[]; labels: string[] }
  | { d: 'table'; cols: string[]; rows: string[][]; check?: boolean }
  | { d: 'rows'; title?: string; items: [title: string, meta: string, tag: string][]; mark?: boolean; selected?: number }
  | { d: 'tiles'; items: [title: string, meta: string, scene: SceneName][]; cols: [wide: number, narrow: number] }
  | { d: 'form'; title: string; fields: [label: string, value: string][]; submit?: string; cols?: number }
  | { d: 'filters'; title: string; groups: [label: string, options: string[]][] }
  | { d: 'search'; placeholder: string; chips: string[] }
  | { d: 'article'; title?: string; paras: string[]; quote?: string }
  | { d: 'math'; prompt: string; a: [number, number]; op: string; b: [number, number] }
  | { d: 'options'; title: string; items: string[]; selected: number }
  | { d: 'steps'; items: string[]; current: number; vertical?: boolean }
  | { d: 'solution'; title: string; steps: string[] }
  | { d: 'board'; cols: [name: string, cards: string[]][] }
  | { d: 'timeline'; items: [date: string, title: string, note: string][] }
  | { d: 'artboard' }
  | { d: 'tools'; items: string[]; vertical?: boolean }
  | { d: 'code'; title: string; lines: string[] }
  | { d: 'note'; title: string; text: string }
  | { d: 'toggles'; title: string; items: [label: string, desc: string, on: boolean][] }
  | { d: 'dialog'; title: string; text: string; actions: string[] }
  | { d: 'person'; name: string; role: string }
  | { d: 'footer'; items: string[] }

export type SceneName = 'vas' | 'lengkung' | 'daun' | 'kursi' | 'bukit' | 'buku' | 'cangkir' | 'kain' | 'peta' | 'potret'

export interface SlotDef {
  key: string
  kind: ComponentKind
  name: string
  optional: boolean
  allowedActions: string[]
  draw: DrawSpec
}

export type LayoutNode =
  | { slot: string; h: number; w?: number }
  | { row: LayoutNode[]; gap?: number; w?: number }
  | { col: LayoutNode[]; gap?: number; w?: number }

export interface TemplateDef {
  id: string
  version: number
  name: string
  task: TaskTag
  density: Density
  device: Device[]
  profile: ProfileId
  tweak?: Partial<Tokens>
  fits: string
  tradeoff: string
  composition: string
  mobile: string
  pad: { wide: number; narrow: number }
  slots: SlotDef[]
  wide: LayoutNode
  narrow: LayoutNode
}

export interface ProfileDef {
  id: ProfileId
  version: number
  name: string
  focus: string
  rules: string[]
  principle: string
  decoration: string
  good: string
  bad: string
  reason: string
  tokens: Tokens
}

/** Area tambahan pengguna, digambar sebagai blok berlabel. */
export interface ExtraArea {
  key: string
  name: string
  anchor: string
  position: 'before' | 'after'
}

export interface PlacedSlot {
  key: string
  name: string
  number: number
  rect: Rect
}

export interface Composition {
  view: ViewName
  viewBox: [number, number, number, number]
  slots: PlacedSlot[]
}
