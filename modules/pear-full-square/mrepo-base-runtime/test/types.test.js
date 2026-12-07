// The types a runtime's mrepo holds, on a repository made for the test:
// types in its avro layer, one topic, the document of the types by URI.
import test from 'brittle'
import fs, { mkdtempSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import { p2pgitBackend, writer, openRepo } from 'mycelium-git'
import { record, pathOf } from 'mycelium-topic-folder'
import { typesOf, HELD, HELD_TYPE } from '../index.js'

const author = { name: 'test', email: 'test@localhost' }
const PART = { type: 'record', name: 'haiccing.basePackageX.part', fields: [{ name: 'n', type: 'long' }] }
const WHOLE = { type: 'record', name: 'haiccing.basePackageX.whole', fields: [{ name: 'title', type: 'string' }, { name: 'parts', type: { type: 'array', items: 'haiccing.basePackageX.part' }, default: [] }] }
const LONE = { type: 'record', name: 'haiccing.basePackageX.lone', fields: [{ name: 'p', type: 'haiccing.basePackageX.gone' }] }

// A repository, its avro layer holding these types (none: no avro layer).
async function repoWith (t, types) {
  const dir = mkdtempSync(join(tmpdir(), 'types-'))
  t.teardown(() => rmSync(dir, { recursive: true, force: true }))
  const backend = p2pgitBackend(join(dir, '.git'), { fs })
  await backend.init()
  const w = writer(backend)
  await w.createLayer('main', 'Create main', { author })
  if (types) {
    await w.createLayer('avro', 'Create avro', { author })
    const c = await w.change('avro')
    await c.put('/.layer.json', Buffer.from('{}'))
    if (Object.keys(types).length) await c.put(pathOf('/types', 1795312345678), Buffer.from(JSON.stringify(record(HELD, HELD_TYPE, { types: Object.fromEntries(Object.entries(types).map(([uri, schema]) => [uri, { text: JSON.stringify(schema) }])) }, 1795312345678))))
    await c.commit('Its types', { author })
  }
  return openRepo(backend)
}

test('the types an mrepo holds: read from its avro layer as its runtime starts; a type by its name, the types it names made with it', async (t) => {
  t.alike([HELD, HELD_TYPE], ['/avro/types', 'haiccing/base-component-avro-registry/held-types'], 'where: its own avro layer, one topic, the document of the types by URI')
  const types = await typesOf(await repoWith(t, { 'haiccing/base-package-x/part': PART, 'haiccing/base-package-x/whole': WHOLE, 'haiccing/base-package-x/lone': LONE }))
  t.alike(Object.keys(types), ['type'], 'a type by its URI, nothing more: no check by it here (internal is trusted)')
  t.is(types.type('haiccing/base-package-x/whole').name, 'haiccing.basePackageX.whole', 'a type by its URI; the one it names made first')
  t.is(types.type('haiccing/base-package-x/whole'), types.type('haiccing/base-package-x/whole'), 'made once, kept')
  const whole = types.type('haiccing/base-package-x/whole')
  t.alike(JSON.parse(JSON.stringify(whole.fromBuffer(whole.toBuffer({ title: 'a', parts: [{ n: 1 }] })))), { title: 'a', parts: [{ n: 1 }] }, 'a value written and read by it')
  t.exception(() => types.type('haiccing/base-package-x/none'), /type not held: haiccing\/base-package-x\/none \(not in this mrepo's avro layer, \/avro\/types; a type not held is the schema registry's to give\)/, 'a type it does not hold: refused, said, with where it would be')
  t.exception(() => types.type('../packages/x'), /not a type's name/, 'a path out of it: refused')
  t.exception(() => types.type('haiccing/base-package-x/lone'), /type not held: haiccing\/base-package-x\/gone/, 'one that names a type it does not hold: said')
  t.is(types.type('haiccing/base-package-x/part').name, 'haiccing.basePackageX.part', 'one that failed left no name behind: the others still made')
  t.alike([types.type('avro/string').typeName, types.type('avro/long').typeName], ['string', 'long'], 'one of AVRO\'s own, by its URI: a type it has without a file')
  t.exception(() => types.type('avro/array'), /not a type of AVRO's own: avro\/array/, 'avro/ and none: said')
})

test('an mrepo with no avro layer, or nothing in it: it holds none, AVRO\'s own still had', async (t) => {
  for (const [what, types] of [['no avro layer', null], ['nothing in it', {}]]) {
    const held = await typesOf(await repoWith(t, types))
    t.exception(() => held.type('haiccing/base-package-x/part'), /type not held: haiccing\/base-package-x\/part/, `${what}: none held`)
    t.is(held.type('avro/string').typeName, 'string', `${what}: AVRO's own still had`)
  }
})
