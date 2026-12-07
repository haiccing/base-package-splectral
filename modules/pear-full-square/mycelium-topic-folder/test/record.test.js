import test from 'brittle'
import { record, stamp, tick, pathOf, next, latest, update } from '../index.js'

// A reader standing in for a repository or an execution: its files by path.
const readerOf = files => ({
  select: async uri => Object.keys(files).filter(p => p.startsWith(uri.slice(0, -1)) && !p.slice(uri.length - 1).includes('/')).map(p => [p]),
  read: async p => { if (!(p in files)) throw new Error('none'); return Buffer.from(JSON.stringify(files[p])) }
})

test('a record: a data container, its value\'s type in its headers; stamped with its offset as it arrives', (t) => {
  const rec = record('/t', 'avro/long', 3)
  t.alike(Object.keys(rec), ['topic', 'key', 'offset', 'timestamp', 'headers', 'value'], 'as its type has it, and its value')
  t.alike([rec.offset, rec.key, rec.headers], [null, null, { valueType: 'avro/long' }], 'not arrived yet: no offset; its value\'s type named')
  t.is(new Date(rec.timestamp).toISOString(), rec.timestamp, 'when it was made: a time as JSON holds one')
  t.is(stamp(rec, 1795312345678).offset, 1795312345678, 'stamped')
  t.is(record('/t', 'avro/long', null).value, null, 'a tombstone: no value')
})

test('the writing process\'s clock: now, or the last plus one; the next of a topic by it, any number of records between commits', (t) => {
  const a = tick()
  t.ok(a < tick(), 'never two the same')
  const far = Date.now() + 100000
  t.is(next('/t', 'avro/long', 1, far).offset, far, 'the first after: now')
  t.is(next('/t', 'avro/long', 1, far - 5).offset, far + 1, 'a clock behind the last: the last plus one')
  t.is(pathOf('/runtime/hooks', 1795312345678), '/runtime/hooks/1795312345678.json', 'a record under its offset, 13 digits')
})

test('latest: the highest offset, parsed; none: null; a hidden file not a record', async (t) => {
  const files = {
    '/x/1795312345678.json': record('/x', 'avro/long', 1, 1795312345678),
    '/x/1795312345690.json': record('/x', 'avro/long', 2, 1795312345690),
    '/x/.layer.json': { mode: 'atomic' }
  }
  t.is((await latest(readerOf(files), '/x')).value, 2)
  t.is(await latest(readerOf(files), '/y'), null)
})

test('update: a document topic changed by an array of changes, the latest read, a key set, a value null deleted; the new record returned', async (t) => {
  const files = {}
  const first = await update(readerOf(files), '/p', 'org/pkg/doc', 'items', [{ key: 'a', value: { n: 1 } }, { key: 'b', value: { n: 2 } }])
  t.alike([first.topic, first.headers.valueType, first.value], ['/p', 'org/pkg/doc', { items: { a: { n: 1 }, b: { n: 2 } } }], 'none before: an empty document, each set; a named record of one field')
  t.is(Object.keys(files).length, 0, 'nothing written: the caller writes it')
  files[pathOf('/p', first.offset)] = first
  const second = await update(readerOf(files), '/p', 'org/pkg/doc', 'items', [{ key: 'a', value: null }, { key: 'c', value: { n: 3 } }])
  t.alike(second.value, { items: { b: { n: 2 }, c: { n: 3 } } }, 'a value null deleted, another added')
  t.ok(second.offset > first.offset, 'after it')
  files[pathOf('/p', second.offset)] = { ...second, offset: second.offset + 1000, value: null }
  const after = await update(readerOf({ [pathOf('/p', second.offset + 1000)]: files[pathOf('/p', second.offset)] }), '/p', 'org/pkg/doc', 'items', [{ key: 'd', value: { n: 4 } }])
  t.alike(after.value, { items: { d: { n: 4 } } }, 'after a tombstone: none, from an empty document')
})
