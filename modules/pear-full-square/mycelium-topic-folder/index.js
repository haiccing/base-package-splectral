// mycelium-topic-folder: a topic implemented on a folder: its records named
// by their offset, in a folder on disk (a streaming folder, its offsets given
// under the folder's lock) or in a layer (a topic's folder there, its
// offsets from the writing process's clock); the latest record read.
//
// A streaming folder, on disk: a record a file, its name its offset, the
// milliseconds since the epoch when it arrived (13 digits); offsets only
// grow, never two the same, not consecutive. Kept in buckets, folders
// named by a prefix of the offset, a level each length (5 digits: about
// 28 hours; 6: about 2.8), so no folder grows without end:
//   <folder>/17953/179531/1795312345678.json
// The buckets are the folder's: a record is named by its offset alone.
//   const log = stream(folder, json, { buckets: [5, 6] })
//   log.create(value)      a record arrived: its offset given under the
//                          folder's lock (now, or the highest there plus
//                          one), written, -> its offset (a number). A
//                          function is called with the offset, for a
//                          record that says its own: create(o => ({...}))
//   log.reserve()          an offset given, no record written here: the
//                          stream as a clock for what arrives beside it
//   log.put(offset, value) a record under an offset given elsewhere (the
//                          same record in another folder: one name)
//   log.read(offset), log.has(offset), log.remove(offset)
//   log.list({ after, before, limit, ascending })
//                          its offsets, the newest first (the natural
//                          order, descending); after/before: offsets
//                          greater/less than; limit: at most so many
// The lock is the operating system's, on <folder>/.lock, held while an
// offset is given and its file written, released when its holder dies; the
// file holds the last offset given.
//
// A topic's records in a layer, a file each under its offset, flat
// (<topic>/<13 digits>.json), read through what reads the layer (a
// repository, an execution: { select, read }):
//   record(topic, valueType, value, offset, key)
//                          a record, a data container: where it is (topic,
//                          offset), when it was made (timestamp, ISO 8601),
//                          its payload (key, value) described by its
//                          headers, its value's type there by URI
//                          (headers.valueType). A record with no value
//                          (value: null), a tombstone: its topic's datum
//                          gone
//   stamp(rec, offset)     a record given its offset, as it arrives
//   tick(now)              the writing process's clock: now, or the last
//                          it gave plus one; never two the same in one
//                          process
//   pathOf(topic, offset)  where a record is in its topic's folder
//   next(topic, valueType, value)
//                          the next record of a topic, its offset from the
//                          process's clock (max(now, last + 1)): any number
//                          of records between commits, a repeat appended
//   latest(reader, topic)  a topic's latest record, parsed (the highest
//                          13-digit name in its folder), or null; a setting
//                          is its topic's latest record. What is committed:
//                          an action's puts are not read back before its
//                          commit
//   update(reader, topic, valueType, field, changes)
//                          a document topic changed: its value a named
//                          record of one field holding a map; its latest
//                          record's value read (none, or a tombstone: an
//                          empty map), each change of the array, { key,
//                          value }, set, a value null deleted; -> the new
//                          record (next), for the caller to write
import { writeFileSync, renameSync, readFileSync, readdirSync, mkdirSync, rmSync, existsSync, openSync, closeSync } from 'bare-fs'
import fsx from 'fs-native-extensions'
import { join } from 'bare-path'

export const BUCKETS = [5, 6]
export const DIGITS = 13
export const LOCK = '.lock'
export const nameOf = offset => String(offset).padStart(DIGITS, '0')
export const isOffset = name => typeof name === 'string' && name.length === DIGITS && /^\d+$/.test(name)
// A record's place below its folder: its buckets, then its name.
export const bucketsOf = (offset, buckets = BUCKETS) => buckets.map(n => nameOf(offset).slice(0, n))
export const placeOf = (offset, buckets = BUCKETS) => [...bucketsOf(offset, buckets), nameOf(offset)].join('/')

export function stream (folder, encoding, { buckets = BUCKETS, now = Date.now } = {}) {
  const ext = '.' + encoding.extension
  const file = offset => join(folder, ...bucketsOf(offset, buckets), nameOf(offset) + ext)
  // the folders of one level, or the records of the last, in order
  const names = (dir, level) => existsSync(dir)
    ? readdirSync(dir).filter(n => level < buckets.length ? /^\d+$/.test(n) && n.length === buckets[level] : n.endsWith(ext) && isOffset(n.slice(0, -ext.length))).sort()
    : []
  function * walk (dir, level, ascending) {
    const here = names(dir, level)
    if (!ascending) here.reverse()
    for (const n of here) {
      if (level < buckets.length) yield * walk(join(dir, n), level + 1, ascending)
      else yield Number(n.slice(0, -ext.length))
    }
  }
  const write = (offset, value) => {
    const to = file(offset)
    mkdirSync(join(to, '..'), { recursive: true })
    writeFileSync(to + '.part', encoding.encode(value))
    renameSync(to + '.part', to)
    return offset
  }
  // An offset given under the lock: now, or the last given plus one. The
  // last is kept in the lock's file (else: the highest record there).
  const give = then => {
    mkdirSync(folder, { recursive: true })
    const at = join(folder, LOCK)
    const fd = openSync(at, 'a+')
    try {
      fsx.waitForLockSync(fd)
      const kept = Number(readFileSync(at, 'utf8'))
      const offset = Math.max(now(), (kept || (log.list({ limit: 1 })[0] ?? 0)) + 1)
      then(offset)
      writeFileSync(at, String(offset))
      return offset
    } finally { closeSync(fd) }
  }
  const log = {
    folder,
    buckets,
    fileOf: file,
    create: value => give(offset => write(offset, typeof value === 'function' ? value(offset) : value)),
    // an offset of this stream's with no record here: one clock for what
    // arrives beside it (an mrepo's own requests)
    reserve: () => give(() => {}),
    put: (offset, value) => write(offset, value),
    has: offset => existsSync(file(offset)),
    read: offset => encoding.decode(readFileSync(file(offset))),
    remove: offset => rmSync(file(offset), { force: true }),
    list ({ after = null, before = null, limit = Infinity, ascending = false } = {}) {
      const out = []
      for (const o of walk(folder, 0, ascending)) {
        if (out.length >= limit) break
        if (after !== null && o <= after) { if (ascending) continue; else break }
        if (before !== null && o >= before) { if (ascending) break; else continue }
        out.push(o)
      }
      return out
    }
  }
  return log
}

// A record, a data container naming its value's type.
export const record = (topic, valueType, value, offset = null, key = null) => ({ topic, key, offset, timestamp: new Date().toISOString(), headers: { valueType }, value })
// A record given its offset, as it arrives.
export const stamp = (rec, offset) => ({ ...rec, offset })
// The writing process's clock: in one process, now or the last plus one.
let last = 0
export const tick = (now = Date.now()) => (last = Math.max(now, last + 1))

// A topic's records, a file each under its offset, 13 digits.
export const pathOf = (topic, offset) => `${topic}/${nameOf(offset)}.json`
const OFFSET = /^\d{13}\.json$/
export const next = (topic, valueType, value, now = Date.now()) => record(topic, valueType, value, tick(now))
// reader: what selects and reads (a repository, an execution).
// log: none (reads only)
export async function latest (reader, topic) {
  const names = (await reader.select(`${topic}/*`)).map(([p]) => p.slice(p.lastIndexOf('/') + 1)).filter(n => OFFSET.test(n)).sort()
  if (!names.length) return null
  return JSON.parse((await reader.read(`${topic}/${names.at(-1)}`)).toString())
}

// log: none (reads only; the caller writes the record and says what it did)
export async function update (reader, topic, valueType, field, changes) {
  const doc = { ...((await latest(reader, topic))?.value?.[field] ?? {}) }
  for (const { key, value } of changes) {
    if (value === null || value === undefined) delete doc[key]
    else doc[key] = value
  }
  return next(topic, valueType, { [field]: doc })
}
