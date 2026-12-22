/** Skema proyek JSON Schema draft 2020-12. Draf mengizinkan isian kosong, final lebih ketat. */
const str = (max) => ({ type: 'string', maxLength: max })
const id = { type: 'string', pattern: '^[A-Za-z0-9_-]{1,64}$' }
const ids = { type: 'array', items: id, uniqueItems: true, maxItems: 4000 }
const key = (p) => ({ type: 'string', pattern: `^${p}\\d{3,6}$` })
const obj = (properties, extra = {}) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties, ...extra })
const map = (ref, max) => ({ type: 'object', maxProperties: max, propertyNames: id, additionalProperties: { $ref: `#/$defs/${ref}` } })
const LONG = 20000
const hex = { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }
const num = (minimum, maximum) => ({ type: 'number', minimum, maximum })
const texts = { type: 'object', maxProperties: 40, propertyNames: { type: 'string', pattern: '^[A-Za-z0-9.]{1,40}$' }, additionalProperties: str(LONG) }

const tokenProps = {
  canvas: hex, surface: hex, ink: hex, muted: hex, line: hex, primary: hex, onPrimary: hex, accent: hex, onAccent: hex, fontHead: str(200), fontBody: str(200), bodySize: num(12, 28), headSize: num(16, 120), notationSize: num(12, 64),
  space: num(2, 96), radius: num(0, 48), maxWidth: num(320, 1920), elevation: { enum: ['none', 'tipis', 'sedang'] }, motionMs: num(0, 1000), textBackground: { enum: ['solid', 'image'] },
}
const kinds = { enum: ['card', 'nav', 'button', 'form', 'list', 'chart', 'dialog', 'media', 'toolbar'] }
const task = { enum: [null, 'memperkenalkan', 'masuk', 'ringkasan', 'koleksi', 'detail', 'latihan', 'data', 'mengisi', 'pekerjaan', 'konten', 'meninjau', 'preferensi'] }
const nullable = (s) => ({ anyOf: [{ type: 'null' }, s] })
const actionKinds = ['display', 'navigate', 'external', 'anchor', 'back', 'select', 'filter', 'search', 'compute', 'validate', 'save', 'create', 'update', 'delete', 'approve', 'import', 'export', 'upload', 'backup', 'sync', 'login', 'logout', 'pay', 'notify', 'schedule', 'report', 'language', 'integrate', 'custom']

const defs = {
  tokens: obj(tokenProps),
  partialTokens: { type: 'object', additionalProperties: false, properties: tokenProps },
  target: { oneOf: [
    obj({ type: { const: 'none' } }), obj({ type: { const: 'page' }, pageId: id }), obj({ type: { const: 'url' }, url: str(2048) }),
    obj({ type: { const: 'component' }, componentId: id }), obj({ type: { const: 'history' }, fallbackPageId: id }),
  ] },
  action: obj({
    id, key: key('A'), componentId: nullable(id), sharedId: nullable(id), label: str(LONG), trigger: str(LONG), kind: { enum: actionKinds }, target: { $ref: '#/$defs/target' }, guards: str(LONG), success: str(LONG), canFail: { type: 'boolean' },
    failure: str(LONG), recovery: str(LONG), preventDouble: { type: 'boolean' }, destructive: { type: 'boolean' }, safety: { enum: ['none', 'confirm', 'undo'] }, permanent: { type: 'boolean' }, roleIds: ids, capabilityIds: ids,
  }),
  component: obj({
    id, key: key('C'), pageId: id, slotKey: { type: 'string', pattern: '^[A-Za-z0-9.-]{1,64}$' }, kind: kinds, label: str(LONG), purpose: str(LONG), definitionRef: nullable(id), active: { type: 'boolean' }, actionIds: ids, states: texts, dataRefs: ids,
    custom: nullable(obj({ anchor: str(64), position: { enum: ['before', 'after'] } })),
  }),
  shared: obj({ id, key: key('S'), version: num(1, 1e9), kind: kinds, name: str(LONG), purpose: str(LONG), states: texts, actions: ids, dataRefs: ids, scope: str(LONG) }),
  page: obj({
    id, key: key('P'), name: str(LONG), role: { enum: ['awal', 'daftar', 'tugas', 'hasil', 'informasi', 'pengaturan'] }, roleIds: ids, task, templateRef: nullable(obj({ id: { type: 'string', pattern: '^T\\d{2}$' }, version: num(1, 1000) })), componentOrder: ids,
    entryMode: { enum: ['internal', 'external'] }, entryNote: str(LONG), terminal: { type: 'boolean' }, terminalNote: str(LONG), mustComplete: { type: 'boolean' },
    tokenOverrides: nullable(obj({ tokens: { $ref: '#/$defs/partialTokens' }, reason: str(LONG) })),
  }),
  data: obj({ id, key: key('X'), name: str(LONG), origin: { enum: ['bundled', 'local', 'session', 'service', 'user'] }, fields: str(LONG), sensitivity: { enum: ['public', 'internal', 'personal'] }, retention: str(LONG), owner: str(LONG) }),
  capability: obj({ id, key: { type: 'string', pattern: '^(E\\d{2}|K\\d{3,6})$' }, engineRef: { type: 'string', pattern: '^(E\\d{2}|X)$' }, name: str(LONG), config: texts, scope: { enum: ['actions', 'global'] }, globalReason: str(LONG), bindings: ids, origin: { enum: ['manual', 'suggested'] }, active: { type: 'boolean' } }),
  decision: obj({ id, key: key('D'), ruleId: { type: 'string', pattern: '^(R\\d{2}|BENTUK|DEP)$' }, affectedIds: ids, prior: str(LONG), chosen: str(LONG), reason: str(LONG), inputFingerprint: str(64), status: { enum: ['active', 'superseded', 'archived'] } }),
  archived: obj({ reason: str(400), revision: num(0, 1e9), component: { $ref: '#/$defs/component' }, actions: { type: 'array', maxItems: 4000, items: { $ref: '#/$defs/action' } } }),
}

const project = {
  id, name: str(LONG), purpose: str(LONG), schemaVersion: { const: 2 }, catalogVersion: str(32), ruleVersion: str(32), revision: { type: 'integer', minimum: 0, maximum: 1e9 }, pageOrder: { ...ids, maxItems: 100 }, startPageId: nullable(id),
  profile: nullable(obj({ id: { enum: ['editorial', 'terminal', 'matematika', 'personal', 'operasional', 'kreatif'] }, tokens: { $ref: '#/$defs/tokens' }, source: str(400) })),
  targetConstraints: obj({ account: { enum: ['unspecified', 'forbidden', 'allowed', 'required'] }, data: { enum: ['unspecified', 'device-only', 'services-allowed'] }, audience: str(LONG), mainTask: str(LONG), prohibitions: str(LONG), task, density: { enum: [null, 'lapang', 'sedang', 'padat'] }, device: { enum: [null, 'ponsel', 'desktop'] }, quality: { type: 'array', maxItems: 20, uniqueItems: true, items: str(32) } }),
  roles: { type: 'array', maxItems: 50, items: obj({ id, key: key('R'), name: str(LONG) }) },
  pages: map('page', 100), components: map('component', 2000), shared: map('shared', 500), actions: map('action', 4000), dataSources: map('data', 500), capabilities: map('capability', 200), decisions: map('decision', 2000),
  archive: { type: 'array', maxItems: 200, items: { $ref: '#/$defs/archived' } }, noEngineConfirmed: { type: 'boolean' },
  counters: obj(Object.fromEntries(['P', 'C', 'A', 'D', 'S', 'K', 'X', 'R'].map((k) => [k, { type: 'integer', minimum: 0, maximum: 999999 }]))),
  uiPassed: nullable(str(64)), purposeDone: { type: 'boolean' }, reviewAck: nullable(str(64)),
  /** Ekstensi bernamespace, misalnya "x-lab.catatan". */
  extensions: { type: 'object', maxProperties: 20, propertyNames: { type: 'string', pattern: '^x-[a-z0-9]+\\.[a-z0-9-]+$' }, additionalProperties: { type: ['string', 'number', 'boolean'] } },
}

const filled = (max) => ({ type: 'string', maxLength: max * 2, pattern: '\\S' })
export const draftSchema = { $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'project-draft', ...obj(project), $defs: defs }
export const finalSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'project-final',
  ...obj({ ...project, purpose: filled(2000), pageOrder: { ...project.pageOrder, minItems: 1 }, startPageId: id, profile: project.profile.anyOf[1], purposeDone: { const: true }, reviewAck: str(64) }),
  $defs: { ...defs, page: { ...defs.page, properties: { ...defs.page.properties, name: filled(80), templateRef: defs.page.properties.templateRef.anyOf[1], componentOrder: { ...ids, minItems: 1 } } } },
}
export const backupSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema', $id: 'backup',
  ...obj({ format: { const: 'uiux-director-backup' }, formatVersion: { const: 1 }, schemaVersion: { type: 'integer', minimum: 1, maximum: 1000 }, catalogVersion: str(32), ruleVersion: str(32), compilerVersion: str(32), checksum: str(64), project: { type: 'object' } }),
}
