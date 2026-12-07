// request-type: a type the mrepo needs and does not hold, requested of the
// schema registry through its link, kept in its avro layer (README.md
// beside it). A wait in the function call: the request needing it never
// sees it; it shows in the registry's request log, as any request does.
import { join } from 'bare-path'
import { uriOf, primitiveOf } from 'mycelium-avro'
import { filled, drop, completed, hasInbox, MREPOS, AUTHOR } from 'mrepo-base-request'
import { latest, update, nameOf } from 'mycelium-topic-folder'
import { typesOf, refers, HELD, HELD_TYPE } from '../types/index.js'

// How long the registry is waited for, in seconds: a local mrepo, a get of
// milliseconds.
export const TYPE_TIMEOUT = 10
// The link to the registry, in the avro layer: one topic, its record laid
// by the setup of the package that defines the mrepo, its value a link
// ({ uri }).
export const LINK = '/avro/registry/link'
// The type of the schema the registry attaches (its package declares it).
export const SCHEMA = 'haiccing/base-component-avro-registry/schema'

// The registry's answer read by code made for its type, not by the types the
// mrepo holds (nothing is preloaded; base-docs-avro, "Build time and runtime
// apart"): an attachment's content, the base64 text of AVRO's binary of a
// schema (SCHEMA: a record of one string, `text`, the schema's JSON text),
// whose binary is the string's. -> { text }. Checked at build time against
// the declared type, by compatibility (the registry component's test); a
// schema never changes under its URI, so the fixed reader stays right.
export const schemaRead = content => ({ text: primitiveOf('avro/string').fromBuffer(Buffer.from(content, 'base64')) })

// One request for types at a time: the pass and a job never write the
// avro layer at once (a variant written by the runtime the same way).
let held = Promise.resolve()
export const oneAtATime = fn => {
  const run = held.then(fn, fn)
  // catch: a request for types that failed: its caller has the failure; the next one goes on
  held = run.catch(() => {})
  return run
}

// requestTypes(ctx, uris, { timeout }) -> the URIs requested. Each not held
// whole (it, and the types it names), one of AVRO's own never: requested
// with what it names, written in one commit, a new record of the types
// held (the update helper: each { text } by its URI), ctx.types read again.
export async function requestTypes (ctx, uris = [], { timeout = TYPE_TIMEOUT } = {}) {
  if (!uris.length) return []
  return oneAtATime(async () => {
    const wanted = uris.filter(u => !holds(ctx, u))
    if (!wanted.length) return []
    const registry = await reach(ctx, wanted[0])
    // what it names first, before anything is written: none held half
    const schemas = new Map()
    const want = async (uri, by = null) => {
      if (schemas.has(uri) || holds(ctx, uri)) return
      let schema
      // catch: a named type that cannot be had fails the whole, said
      try { schema = await asked(ctx, registry, uri, timeout) } catch (err) { throw by ? new Error(`type not held: ${uri}, named in ${by}`, { cause: err }) : err }
      schemas.set(uri, schema)
      for (const name of refers(JSON.parse(schema))) {
        const other = uriOf(name)
        if (!other) throw new Error(`type not held: ${name}, named in ${uri} (no URI for that name)`)
        await want(other, uri)
      }
    }
    for (const uri of wanted) await want(uri)
    const rec = await update(ctx.repo, HELD, HELD_TYPE, 'types', [...schemas].map(([uri, text]) => ({ key: uri, value: { text } })))
    const c = await ctx.writer.change('avro')
    await c.put(`${HELD.slice('/avro'.length)}/${nameOf(rec.offset)}.json`, Buffer.from(JSON.stringify(rec) + '\n'))
    await c.commit(`Types requested of the schema registry: ${[...schemas.keys()].join(', ')}`, { author: AUTHOR })
    ctx.types = await typesOf(ctx.repo)
    return [...schemas.keys()]
  })
}

// Held whole: resolvable, the types it names included.
function holds (ctx, uri) {
  // catch: not held, or what it names not held
  try { ctx.types.type(uri); return true } catch { return false }
}

// Where the registry is: by its link, side by side under the work folder's
// mrepos/; its inbox there (<dir>/haicc/inbox), or nothing is dropped (a drop makes the folder,
// and the registry's deploy would then be refused, in the way).
async function reach (ctx, uri) {
  // (no link here, the registry itself, a package without one, or a
  // tombstone: fails at once)
  // catch: no avro layer: no link
  const link = (await latest(ctx.repo, LINK).catch(() => null))?.value ?? null
  if (!link?.uri) throw new Error(`type not held: ${uri} (no link to the schema registry here)`)
  if (!ctx.work) throw new Error(`type not held: ${uri} (the schema registry is not reachable: no work folder)`)
  const dir = join(ctx.work, MREPOS, link.uri)
  if (!hasInbox(dir)) throw new Error(`type not held: ${uri} (the schema registry is not reachable: no inbox at ${dir})`)
  return { uri: link.uri, dir }
}

// One type asked of the registry: a filled request (a URI's characters
// never a command's words), dropped into its inbox, its completion waited
// for; the schema its attachment, of the registry's type, read by the fixed
// reader. -> the schema's text
async function asked (ctx, registry, uri, timeout) {
  const here = ctx.uri ?? ctx.name
  const request = filled({ protocol: 'avro-registry', action: 'get', uri: ['main', uri] }, { from: here, to: registry.uri, reply: `/${here}/avro` })
  const offset = drop(registry.dir, request)
  const text = await completed(registry.dir, offset, { timeout })
  if (!text) throw new Error(`type not held: ${uri} (the schema registry did not complete the request in ${timeout} s)`)
  const done = JSON.parse(text).value?.returned
  if (done?.status !== 'done') throw new Error(`type not held: ${uri} (${done?.message ?? 'the schema registry returned nothing'})`)
  const [a] = done.attachments
  return schemaRead(a.content).text
}
