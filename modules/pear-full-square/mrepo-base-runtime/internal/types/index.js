// types: the types a runtime's own mrepo holds, in its avro layer, for what
// its code does not know: a value whose type its data names (README.md
// beside it).
import { typeOf, uriOf, primitiveOf } from 'mycelium-avro'
import { latest } from 'mycelium-topic-folder'

// Where an mrepo holds its types: its avro layer, one topic, its value the
// document of the types by URI, a held-types ({ types: { <uri>: schema } },
// each { text }, the schema's JSON text; the registry component's type).
export const HELD = '/avro/types'
export const HELD_TYPE = 'haiccing/base-component-avro-registry/held-types'

// The named types a schema refers to and does not define itself.
export function refers (schema) {
  const defined = new Set()
  const used = new Set()
  const walk = s => {
    if (typeof s === 'string') { if (s.includes('.')) used.add(s); return }
    if (Array.isArray(s)) return s.forEach(walk)
    if (!s || typeof s !== 'object') return
    if (typeof s.name === 'string' && ['record', 'enum', 'fixed', 'error'].includes(s.type)) defined.add(s.name)
    for (const f of s.fields ?? []) walk(f.type)
    if (s.items) walk(s.items)
    if (s.values) walk(s.values)
    if (s.type && typeof s.type === 'object') walk(s.type)
  }
  walk(schema)
  return [...used].filter(n => !defined.has(n))
}

// typesOf(repo) -> { type(uri) }: every type the mrepo holds read once, as
// its runtime starts; from then a type is had without a read (a type never
// changes under its URI). A type made when
// first asked, the types it names made first. What cannot be read is
// thrown, with the file: a runtime does not start on types it cannot read.
// log: none (reads only; whoever asks says what it did)
export async function typesOf (repo) {
  const schemas = new Map()
  // (no avro layer, no record, or a tombstone: it holds none)
  // catch: no avro layer: none held
  for (const [uri, { text }] of Object.entries((await latest(repo, HELD).catch(() => null))?.value?.types ?? {})) {
    // catch: not JSON: said with the type it is
    try { schemas.set(uri, JSON.parse(text)) } catch (err) { throw new Error(`not a type's schema: ${uri} (${err.message})`, { cause: err }) }
  }
  const named = {}
  const types = new Map()
  const type = uri => {
    if (types.has(uri)) return types.get(uri)
    // one of AVRO's own, by its URI (avro/<name>): held by every mrepo, no file
    // (avro/ and none of them: said by primitiveOf)
    const own = typeof uri === 'string' ? primitiveOf(uri) : null
    if (own) { types.set(uri, own); return own }
    if (typeof uri !== 'string' || !uri || uri.split('/').some(p => !p || p === '.' || p === '..')) throw new Error(`not a type's name: ${uri}`)
    const schema = schemas.get(uri)
    if (!schema) throw new Error(`type not held: ${uri} (not in this mrepo's avro layer, ${HELD}; a type not held is the schema registry's to give)`)
    for (const name of refers(schema)) {
      if (name in named) continue
      const other = uriOf(name)
      if (!other) throw new Error(`type not held: ${name}, named in ${uri} (no URI for that name)`)
      type(other)
    }
    // made beside what is known so far: a schema that fails leaves no name behind
    const known = { ...named }
    const t = typeOf(schema, known)
    Object.assign(named, known)
    types.set(uri, t)
    return t
  }
  return { type }
}
