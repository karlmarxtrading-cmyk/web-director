import type { ComponentKind, Density, Device, ProfileId, TaskTag, Tokens } from '../design/types.ts'

export const SCHEMA_VERSION = 2
export const CATALOG_VERSION = '1.0.0'
export const RULE_VERSION = '1.0.0'
export const COMPILER_VERSION = '1.0.0'
export const BACKUP_FORMAT = 'uiux-director-backup'

export const LIMITS = {
  purpose: 2000,
  pageName: 80,
  free: 1000,
  projectName: 80,
  pages: 100,
  components: 2000,
  actions: 4000,
  importBytes: 10 * 1024 * 1024,
  importDepth: 32,
  checkpoints: 10,
  undo: 30,
} as const

export type ActionKind =
  | 'display' | 'navigate' | 'external' | 'anchor' | 'back'
  | 'select' | 'filter' | 'search' | 'compute' | 'validate'
  | 'save' | 'create' | 'update' | 'delete' | 'approve'
  | 'import' | 'export' | 'upload' | 'backup' | 'sync'
  | 'login' | 'logout' | 'pay' | 'notify' | 'schedule' | 'report' | 'language' | 'integrate' | 'custom'

export type Target =
  | { type: 'none' }
  | { type: 'page'; pageId: string }
  | { type: 'url'; url: string }
  | { type: 'component'; componentId: string }
  | { type: 'history'; fallbackPageId: string }

export interface Action {
  id: string
  key: string
  componentId: string | null
  sharedId: string | null
  label: string
  trigger: string
  kind: ActionKind
  target: Target
  guards: string
  success: string
  canFail: boolean
  failure: string
  recovery: string
  preventDouble: boolean
  destructive: boolean
  safety: 'none' | 'confirm' | 'undo'
  /** Penyimpanan permanen dinyatakan eksplisit, tidak ditebak dari teks. */
  permanent: boolean
  roleIds: string[]
  capabilityIds: string[]
}

export interface Component {
  id: string
  key: string
  pageId: string
  slotKey: string
  kind: ComponentKind
  label: string
  purpose: string
  definitionRef: string | null
  active: boolean
  actionIds: string[]
  /** Jawaban kontrak per jenis, memakai kunci dari KIND_FIELDS. */
  states: Record<string, string>
  dataRefs: string[]
  custom: { anchor: string; position: 'before' | 'after' } | null
}

export interface SharedDefinition {
  id: string
  key: string
  version: number
  kind: ComponentKind
  name: string
  purpose: string
  states: Record<string, string>
  actions: string[]
  dataRefs: string[]
  scope: string
}

export type PageRole = 'awal' | 'daftar' | 'tugas' | 'hasil' | 'informasi' | 'pengaturan'

export interface Page {
  id: string
  key: string
  name: string
  role: PageRole
  roleIds: string[]
  task: TaskTag | null
  templateRef: { id: string; version: number } | null
  componentOrder: string[]
  entryMode: 'internal' | 'external'
  entryNote: string
  terminal: boolean
  terminalNote: string
  mustComplete: boolean
  tokenOverrides: { tokens: Partial<Tokens>; reason: string } | null
}

export interface DataSource {
  id: string
  key: string
  name: string
  origin: 'bundled' | 'local' | 'session' | 'service' | 'user'
  fields: string
  sensitivity: 'public' | 'internal' | 'personal'
  retention: string
  owner: string
}

export interface Capability {
  id: string
  key: string
  engineRef: string
  name: string
  config: Record<string, string>
  scope: 'actions' | 'global'
  globalReason: string
  bindings: string[]
  origin: 'manual' | 'suggested'
  active: boolean
}

export interface Decision {
  id: string
  key: string
  ruleId: string
  affectedIds: string[]
  prior: string
  chosen: string
  reason: string
  inputFingerprint: string
  status: 'active' | 'superseded' | 'archived'
}

export interface Role { id: string; key: string; name: string }

export interface ProjectProfile {
  id: ProfileId
  tokens: Tokens
  source: string
}

export interface TargetConstraints {
  account: 'unspecified' | 'forbidden' | 'allowed' | 'required'
  data: 'unspecified' | 'device-only' | 'services-allowed'
  audience: string
  mainTask: string
  prohibitions: string
  task: TaskTag | null
  density: Density | null
  device: Device | null
  quality: string[]
}

export interface ArchivedComponent {
  reason: string
  revision: number
  component: Component
  actions: Action[]
}

export interface Project {
  id: string
  name: string
  purpose: string
  schemaVersion: number
  catalogVersion: string
  ruleVersion: string
  revision: number
  pageOrder: string[]
  startPageId: string | null
  profile: ProjectProfile | null
  targetConstraints: TargetConstraints
  roles: Role[]
  pages: Record<string, Page>
  components: Record<string, Component>
  shared: Record<string, SharedDefinition>
  actions: Record<string, Action>
  dataSources: Record<string, DataSource>
  capabilities: Record<string, Capability>
  decisions: Record<string, Decision>
  archive: ArchivedComponent[]
  noEngineConfirmed: boolean
  counters: Record<'P' | 'C' | 'A' | 'D' | 'S' | 'K' | 'X' | 'R', number>
  /** Sidik isi saat tahap UI lolos dan saat pemilik mengakui pemeriksaan manual. */
  uiPassed: string | null
  purposeDone: boolean
  reviewAck: string | null
  extensions: Record<string, unknown>
}

export type Severity = 'block' | 'review' | 'suggest'

export interface Remedy {
  label: string
  /** Usulan perubahan. Tidak pernah berjalan sebelum pengguna memilihnya. */
  commands?: Command[]
  decision?: { chosen: string; reason: string }
}

export interface Finding {
  id: string
  ruleId: string
  severity: Severity
  phase: number
  entityIds: string[]
  fieldPath: string
  title: string
  explanation: string
  remedies: Remedy[]
  fingerprint: string
  stage: 'purpose' | 'pages' | 'engines'
  /** Untuk R18: aturan asal yang keputusannya perlu dikonfirmasi ulang. */
  decides?: string
}

export type Edit<T> = Partial<Omit<T, 'id' | 'key'>>

export interface SlotSeed { key: string; kind: ComponentKind; name: string }

export type Command =
  | { op: 'project/update'; patch: Partial<Pick<Project, 'name' | 'purpose' | 'purposeDone' | 'noEngineConfirmed'>> }
  | { op: 'constraints/update'; patch: Partial<TargetConstraints> }
  | { op: 'profile/set'; profile: ProjectProfile }
  | { op: 'role/add'; name: string }
  | { op: 'role/remove'; roleId: string }
  | { op: 'page/add'; name: string; role: PageRole; after?: string | null }
  | { op: 'page/update'; pageId: string; patch: Partial<Pick<Page, 'name' | 'role' | 'roleIds' | 'task' | 'entryMode' | 'entryNote' | 'terminal' | 'terminalNote' | 'mustComplete' | 'tokenOverrides'>> }
  | { op: 'page/start'; pageId: string }
  | { op: 'page/move'; pageId: string; by: -1 | 1 }
  | { op: 'page/duplicate'; pageId: string; name: string }
  | { op: 'page/remove'; pageId: string; redirectTo: string | null; removeActions: boolean; newStart: string | null }
  | { op: 'template/set'; pageId: string; template: { id: string; version: number }; slots: SlotSeed[]; mapping: Record<string, string>; order: string[] }
  | { op: 'slot/enable'; pageId: string; slot: SlotSeed; order: string[] }
  | { op: 'component/update'; componentId: string; patch: Partial<Pick<Component, 'label' | 'purpose' | 'active' | 'dataRefs'>> & { states?: Record<string, string> } }
  | { op: 'component/addCustom'; pageId: string; anchor: string; position: 'before' | 'after'; kind: ComponentKind; label: string }
  | { op: 'component/removeCustom'; componentId: string }
  | { op: 'action/add'; componentId: string; kind: ActionKind; label: string }
  | { op: 'action/update'; actionId: string; patch: Edit<Omit<Action, 'componentId' | 'sharedId' | 'capabilityIds'>> }
  | { op: 'action/remove'; actionId: string }
  | { op: 'action/newPage'; actionId: string; name: string }
  | { op: 'shared/create'; componentId: string; name: string }
  | { op: 'shared/use'; componentId: string; sharedId: string }
  | { op: 'shared/detach'; componentId: string }
  | { op: 'data/add'; name: string }
  | { op: 'data/update'; dataId: string; patch: Edit<DataSource> }
  | { op: 'data/remove'; dataId: string }
  | { op: 'capability/add'; engineRef: string; origin: 'manual' | 'suggested'; name: string; config?: Record<string, string>; linkTo?: string }
  | { op: 'capability/update'; capabilityId: string; patch: Partial<Pick<Capability, 'scope' | 'globalReason' | 'name'>> & { config?: Record<string, string> } }
  | { op: 'capability/toggle'; capabilityId: string; active: boolean }
  | { op: 'capability/link'; capabilityId: string; actionId: string; linked: boolean }
  | { op: 'decision/record'; ruleId: string; affectedIds: string[]; prior: string; chosen: string; reason: string; inputFingerprint: string }
  | { op: 'decision/archive'; decisionId: string }
  | { op: 'stage/uiPassed'; fingerprint: string }
  | { op: 'review/ack'; fingerprint: string | null }
  | { op: 'batch'; commands: Command[]; label: string }
  | { op: 'restore'; snapshot: Project }

export interface Envelope {
  projectId: string
  baseRevision: number
  /** Benih acak dari pemanggil. Reducer menurunkan ID darinya sehingga tetap murni. */
  seed: string
  command: Command
}
