// The mrepo checks on packages written here: one well formed, one that
// breaks each.
import test from 'brittle'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import { tmpdir } from 'bare-os'
import { checkStructure, checkProtocol, checkCarried, leaves, contributions } from '../index.js'

function write (dir, files) { for (const [p, t] of Object.entries(files)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), typeof t === 'string' ? t : JSON.stringify(t)) } }
const good = {
  'package.json': { name: 'p', type: 'module', main: 'main.js' },
  'main.js': '',
  'mrepo/README.md': '# mrepo/\n',
  'mrepo/main/.layer.json': { mode: 'atomic', description: 'The data.' },
  'mrepo/runtime/service-state/first.json': { topic: '/runtime/service-state', key: null, offset: null, timestamp: '2026-11-30T00:00:00.000Z', headers: { valueType: 'org/p/service-state' }, value: { state: 'booted' } },
  'mrepo/packages/.layer.json': { mode: 'replicated', description: 'The packages.', packages: ['org/p'] },
  'mrepo/request/pending/default/.layer.json': { mode: 'non-atomic', description: 'Waiting.' },
  'modules/org/m/external/a/index.js': 'export function a () {}\n',
  'modules/org/m/external/a/README.md': '# a\n\nDoes a.\n\n## Signature\n\n## Arguments\n\n## Returns\n\n## Errors\n',
  'protocol.js': 'import { a } from "./modules/org/m/external/a/index.js"\nexport const protocols = { p: { package: "org/p", description: "P.", actions: { a: { uris: ["/"], args: ["x"], description: "A." } } } }\nexport const actions = { p: { a } }\n',
  'modules/third-party.json': { modules: [{ name: 'x', version: '1.0.0' }], omitted: ['y'] },
  'modules/node_modules/x/package.json': { name: 'x', version: '1.0.0' },
  'modules/node_modules/y/package.json': { name: 'y', version: '0.0.0-omitted' }
}

test('a package well formed: its structure, its protocols, what it carries: none', async (t) => {
  const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
  try {
    write(d, good)
    t.alike(leaves(join(d, 'mrepo')), ['main', 'packages', 'request/pending/default'])
    t.alike(contributions(join(d, 'mrepo')), ['runtime/service-state/first.json'], 'a file into a layer another package defines')
    t.alike([...checkStructure(d), ...await checkProtocol(d), ...checkCarried(d)], [])
  } finally { rmSync(d, { recursive: true, force: true }) }
})

test('a package that breaks each', async (t) => {
  const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
  try {
    write(d, {
      ...good,
      'package.json': { name: 'p', type: 'module', main: 'gone.js' },
      'mrepo/stray.txt': 'x',
      'mrepo/main/.layer.json': { mode: 'sometimes' },
      'mrepo/main/README.md': '# no\n',
      'mrepo/packages/.layer.json': { mode: 'replicated', description: 'The packages.', packages: ['nameonly'] },
      'mrepo/runtime/service-state/first.json': { topic: '/runtime/service-state', offset: 1795312345678, headers: {}, value: { state: 'booted' } },
      'mrepo/runtime/service-state/notes.txt': 'x',
      'mrepo/runtime/identity/first.json': { topic: '/runtime/identity', offset: null, headers: { valueType: 'org/p/identity' }, value: { uri: 'local/p' } },
      'protocol.js': 'export const protocols = { p: { actions: { a: { description: "A." }, b: { uris: ["/"], description: "B." } } } }\nexport const actions = { p: { a () {}, c () {} } }\n',
      'modules/node_modules/x/package.json': { name: 'x', version: '2.0.0' },
      'modules/node_modules/y/package.json': { name: 'y', version: '1.0.0' },
      'modules/node_modules/z/package.json': { name: 'z', version: '1.0.0' }
    })
    const s = checkStructure(d).map(p => p.detail)
    t.is(s.length, 8, `structure: a stray file, a mode, no description, a README in a layer, the packages list, a laid record not one, a file not a record, an identity laid\n${s.join('\n')}`)
    t.alike(s.filter(x => x.startsWith('mrepo/runtime/')), ['mrepo/runtime/identity: a package lays no identity (made at deploy, the mrepo\'s own unique URI)', 'mrepo/runtime/service-state/first.json: not a laid record (a JSON object: its topic a string, its offset null, its value\'s type in headers.valueType, a value)', 'mrepo/runtime/service-state/notes.txt: not a laid record (a JSON object: its topic a string, its offset null, its value\'s type in headers.valueType, a value)'], 'the runtime topics: a record laid with an offset, no value\'s type, a file no record; an identity laid: each said')
    const p = (await checkProtocol(d)).map(p => p.detail).sort()
    t.alike(p, ['p a: no uris', 'p a: the function mounted is not its method\'s (external/a/ in org/m)', 'p b: configured, no function', 'p c: a function, not configured', 'p: no description', 'p: no package'].sort(), 'protocol')
    t.alike(checkCarried(d).map(p => p.detail).sort(), ['package.json: main gone.js not there', 'x: 2.0.0 carried, 1.0.0 recorded', 'y: omitted, yet carried (1.0.0)', 'z: carried, not recorded'].sort(), 'carried')
  } finally { rmSync(d, { recursive: true, force: true }) }
})

test('an action is a documented method: its folder, the function it exports, what its README states', async (t) => {
  const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
  try {
    write(d, {
      ...good,
      'modules/org/m/external/a/README.md': '# a\n\nDoes a.\n\n## Signature\n\n## Returns\n',
      'modules/org/m/internal/b/index.js': 'export function b () {}\n',
      'protocol.js': 'import { a } from "./modules/org/m/external/a/index.js"\nimport { b } from "./modules/org/m/internal/b/index.js"\nexport const protocols = { p: { package: "org/p", description: "P.", actions: { a: { uris: ["/"], args: ["x"], description: "A." }, b: { uris: ["/"], description: "B." } } } }\nexport const actions = { p: { a, b } }\n'
    })
    t.alike((await checkProtocol(d)).map(p => p.detail).sort(), [
      'p a: its README does not state its arguments (org/m, external/a/README.md, "## Arguments")',
      'p a: its README does not state its errors (org/m, external/a/README.md, "## Errors")',
      'p b: not a documented method (external/b/ in a module it carries)'
    ], 'a section missing, said; arguments asked where the config names any; an action mounted from elsewhere')
  } finally { rmSync(d, { recursive: true, force: true }) }
})

test('a list that does not end with its own package', (t) => {
  const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
  try {
    write(d, { ...good, 'mrepo/packages/.layer.json': { mode: 'replicated', description: 'The packages.', packages: ['org/p', 'org/docs'] } })
    t.alike(checkStructure(d).map(p => p.detail), ['mrepo/packages/.layer.json: its list ends with org/docs, not with the package itself (p)'], 'the last package of a list defines the mrepo: its own')
  } finally { rmSync(d, { recursive: true, force: true }) }
})

test('hooks: in their place, on a transition, each a command', (t) => {
  const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
  try {
    write(d, {
      ...good,
      'mrepo/runtime/hooks/boot.haicc': '# boot\nprotocol/activate . p\n',
      'mrepo/runtime/hooks/initialise.haicc': 'info/extract\n'
    })
    t.alike(checkStructure(d), [], 'well formed: none')
    write(d, {
      'mrepo/runtime/hooks/reboot.haicc': 'a/b\n',
      'mrepo/runtime/hooks/start/x.haicc': 'a/b\n',
      'mrepo/runtime/hooks/stop.json': ['a/b'],
      'mrepo/runtime/hooks/shutdown.haicc': '# nothing\n',
      'mrepo/runtime/hooks/initialise.haicc': 'Not A Command\n'
    })
    t.alike(checkStructure(d).map(p => p.detail).sort(), [
      'mrepo/runtime/hooks/initialise.haicc: not a command: Not A Command (<protocol>/<action> <URI> <arguments>)',
      'mrepo/runtime/hooks/reboot.haicc: no transition reboot (boot, commission, initialise, start, stop, shutdown, decommission)',
      'mrepo/runtime/hooks/shutdown.haicc: no command in it',
      'mrepo/runtime/hooks/start/x.haicc: not a hook\'s place (hooks/<transition>.haicc, a file a transition)',
      'mrepo/runtime/hooks/stop.json: not a hook\'s place (hooks/<transition>.haicc, a file a transition)'
    ])
  } finally { rmSync(d, { recursive: true, force: true }) }
})

test('a layer\'s structure: a structure type there is, with what it needs', (t) => {
  const said = structure => {
    const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
    try {
      write(d, { ...good, 'mrepo/data/sets/.layer.json': { mode: 'non-atomic', description: 'Sets.', ...(structure === undefined ? {} : { structure }) } })
      return checkStructure(d).map(p => p.detail)
    } finally { rmSync(d, { recursive: true, force: true }) }
  }
  t.alike(said(undefined), [], 'none said: a plain tree')
  t.alike(said({ type: 'tree' }), [])
  t.alike(said({ type: 'offset-files', levels: [5, 6], batch: 50 }), [], 'a topic\'s records as files by their offsets')
  t.alike(said({ type: 'parquet' }), ['mrepo/data/sets/.layer.json: structure type parquet (one of tree, offset-files)'], 'a type there is none of')
  t.alike(said({ type: 'offset-files', levels: [6, 5] }), ['mrepo/data/sets/.layer.json: structure levels (how many of an offset\'s 13 digits name each folder, growing: [5, 6])'])
  t.alike(said({ type: 'offset-files' }), ['mrepo/data/sets/.layer.json: structure levels (how many of an offset\'s 13 digits name each folder, growing: [5, 6])'], 'its levels said')
  t.alike(said({ type: 'offset-files', levels: [5, 6], batch: 0 }), ['mrepo/data/sets/.layer.json: structure batch (a number of records)'])
})

test('explicit, always: a streaming layer declares its structure; without it the layer is a folder: said', (t) => {
  const said = (layer, config) => {
    const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
    try {
      write(d, { ...good, [`mrepo/${layer}/.layer.json`]: { mode: 'non-atomic', description: 'A layer.', ...config } })
      return checkStructure(d).map(p => p.detail)
    } finally { rmSync(d, { recursive: true, force: true }) }
  }
  const missing = l => [`mrepo/${l}/.layer.json: no structure declared (a streaming layer says it: "structure": { "type": "offset-files", "levels": [5, 6] }; without it the layer is a folder)`]
  for (const l of ['haicc/inbox', 'haicc/outbox', 'request/done']) {
    t.alike(said(l, {}), missing(l), `${l}: no structure declared: said`)
    t.alike(said(l, { structure: { type: 'tree' } }), missing(l), `${l}: declared a plain tree: not a stream, said`)
    t.alike(said(l, { structure: { type: 'offset-files', levels: [5, 6] } }), [], `${l}: declared`)
  }
  t.alike(said('request/execute', {}), [], 'a layer that does not stream: nothing to declare')
})

test('the names a package lays into its layers: a URI\'s, or hidden and one of those there are', (t) => {
  const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
  try {
    write(d, { ...good, 'mrepo/main/swarms/.node.json': {}, 'mrepo/main/swarms/.shortcuts.json': [], 'mrepo/main/notes/a-1.json': {} })
    t.alike(checkStructure(d), [], 'a layer\'s config, a node\'s document and shortcuts, data by a URI\'s name: none')
    write(d, { 'mrepo/main/.settings.json': {}, 'mrepo/main/Notes/a.json': {}, 'mrepo/main/a_b.json': {}, 'mrepo/main/layer.json': {} })
    t.alike(checkStructure(d).map(p => p.detail).sort(), [
      'mrepo/main/.settings.json: a hidden name there is none of (.layer.json, .node.json, .shortcuts.json, .lock, .pointer.json)',
      'mrepo/main/Notes: not a URI\'s name (lowercase letters, digits, hyphens, its extensions; hidden: a name starting with a dot)',
      'mrepo/main/a_b.json: not a URI\'s name (lowercase letters, digits, hyphens, its extensions; hidden: a name starting with a dot)'
    ], 'a hidden name the rules do not know, an uppercase name, an underscore: each said; layer.json without its dot is data like any other')
  } finally { rmSync(d, { recursive: true, force: true }) }
})

test('the avro layer: brought by the runtime package; a package lays its variants, a package with a list its link to the registry alone, a laid record; no package laying types; anything else into it: said', (t) => {
  const d = mkdtempSync(join(tmpdir(), 'mrepo-'))
  const MSG = 'mrepo/avro: a package lays its variants into the avro layer (avro/variants/<position>.json), and, with a list, the link to the registry (avro/registry/link/first.json, a laid record) alone; the layer itself is the base-package-runtime\'s'
  const TYPED = 'mrepo/avro/types: a package lays no types into the avro layer (nothing is preloaded: a structure fixed in code is checked at build time, any other type comes from the schema registry)'
  const LINK = { topic: '/avro/registry/link', key: null, offset: null, timestamp: '2026-11-30T00:00:00.000Z', headers: { valueType: 'haiccing/base-package-runtime/link' }, value: { uri: 'local/avro-registry' } }
  try {
    const avro = { 'mrepo/avro/.layer.json': { mode: 'non-atomic', description: 'The types and variants it uses.' }, 'mrepo/avro/variants/haicc/inbox.json': { type: 'org/p/thing' } }
    write(d, { ...good, ...avro, 'package.json': { name: 'base-package-runtime', type: 'module', main: 'main.js' }, 'mrepo/packages/.layer.json': { mode: 'replicated', description: 'The packages.', packages: ['org/base-package-runtime'] }, 'mrepo/avro/registry/link/first.json': LINK })
    t.alike(checkStructure(d), [], 'the runtime package: its avro layer, its variants in it, its registry link a laid record: none')
    write(d, { 'mrepo/avro/types/org/p/thing.avsc': { type: 'record', name: 'org.p.thing', fields: [] } })
    t.alike(checkStructure(d).map(p => p.detail), [TYPED], 'the runtime package laying types: said, nothing is preloaded')
    rmSync(join(d, 'mrepo', 'avro'), { recursive: true, force: true })
    write(d, { 'package.json': { name: 'p', type: 'module', main: 'main.js' }, 'mrepo/packages/.layer.json': { mode: 'replicated', description: 'The packages.', packages: ['org/p'] } })
    write(d, { 'mrepo/avro/variants/main.json': { type: 'org/p/thing/record' } })
    t.absent(checkStructure(d).some(p => p.detail.startsWith('mrepo/avro')), 'another package laying a variant: its own, not said')
    write(d, { 'mrepo/avro/variants/bad.json': { type: 'org/p/thing', more: 1 }, 'mrepo/avro/variants/worse.json': ['x'] })
    t.alike(checkStructure(d).map(p => p.detail).filter(x => x.startsWith('mrepo/avro')), ['mrepo/avro/variants/bad.json: not a variant (<position>.json, { "type": <a type\'s URI> })', 'mrepo/avro/variants/worse.json: not a variant (<position>.json, { "type": <a type\'s URI> })'], 'a variant that names no type alone: said')
    rmSync(join(d, 'mrepo', 'avro'), { recursive: true, force: true })
    write(d, { 'mrepo/avro/.layer.json': { mode: 'non-atomic', description: 'x' } })
    t.alike(checkStructure(d).map(p => p.detail), [MSG], 'another package bringing the layer: said')
    rmSync(join(d, 'mrepo', 'avro'), { recursive: true, force: true })
    write(d, { 'mrepo/avro/registry/link/first.json': LINK })
    t.absent(checkStructure(d).some(p => p.detail.startsWith('mrepo/avro')), 'a package with a list, the link to the registry alone in it, a laid record: its setup\'s, not said')
    write(d, { 'mrepo/avro/types/org/p/thing.avsc': { type: 'record', name: 'org.p.thing', fields: [] } })
    t.alike(checkStructure(d).map(p => p.detail), [TYPED], 'its link and types beside it: the types said, once')
    rmSync(join(d, 'mrepo', 'avro', 'types'), { recursive: true, force: true })
    write(d, { 'mrepo/avro/registry/link/first.json': { uri: 'local/avro-registry' } })
    t.alike(checkStructure(d).map(p => p.detail), ['mrepo/avro/registry/link/first.json: not a laid record (a JSON object: its topic a string, its offset null, its value\'s type in headers.valueType, a value)'], 'the link not a laid record: said')
    write(d, { 'mrepo/avro/registry/link/first.json': LINK })
    rmSync(join(d, 'mrepo', 'packages'), { recursive: true, force: true })
    t.ok(checkStructure(d).some(p => p.detail === MSG), 'the link without a list: said')
    write(d, { 'mrepo/packages/.layer.json': { mode: 'replicated', description: 'The packages.', packages: ['org/p'] }, 'mrepo/avro/registry/link.json': { uri: 'local/avro-registry' } })
    t.ok(checkStructure(d).some(p => p.detail === MSG), 'anything beside link/first.json in avro/registry/, the link of before among them: said')
    rmSync(join(d, 'mrepo', 'avro'), { recursive: true, force: true })
    // a documentation package: its mrepo/ is pages, the layer's page among them
    write(d, { 'mrepo/avro/types/org/p/thing.avsc': { type: 'record', name: 'org.p.thing', fields: [] } })
    write(d, { 'package.json': { name: 'p', type: 'module', main: 'main.js', docs: true } })
    t.absent(checkStructure(d).some(p => p.detail.startsWith('mrepo/avro')), 'a documentation package: its mrepo/ is pages, the layer\'s page among them: not said')
  } finally { rmSync(d, { recursive: true, force: true }) }
  const c = mkdtempSync(join(tmpdir(), 'mrepo-'))
  try {
    write(c, { ...good, 'mrepo/avro/types/org/p/thing.avsc': { type: 'record', name: 'org.p.thing', fields: [] } })
    t.ok(checkStructure(c).some(p => p.detail === TYPED), 'types laid without the layer\'s config, a contribution: said too')
  } finally { rmSync(c, { recursive: true, force: true }) }
})

