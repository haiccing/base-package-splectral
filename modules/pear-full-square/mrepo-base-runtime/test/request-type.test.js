// A type requested of the schema registry, on an mrepo made for the test
// and a registry stood in for: an inbox folder the test reads, its outbox
// written as the registry writes it (the request returned done, the schema
// attached by the registry's type, haiccing/base-component-avro-registry/schema,
// its content built). Then the real pass: the request and execute passes
// run by hand, an action attaching a value of a type not held.
import test from 'brittle'
import fs, { mkdtempSync, mkdirSync, rmSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import { p2pgitBackend, writer, openRepo } from 'mycelium-git'
import { inboxOf, outboxOf, OUTBOX, requestRecord, returned, ensure, internal, post, request, layer, AUTHOR, PENDING, EXECUTE, DONE } from 'mrepo-base-request'
import { execute } from 'mrepo-base-execute'
import { primitiveOf } from 'mycelium-avro'
import { latest, record, pathOf } from 'mycelium-topic-folder'
import { typesOf, requestTypes, schemaRead, variant, LINK, SCHEMA, HELD } from '../index.js'

const NOTE = { type: 'record', name: 'haiccing.testFixture.note', fields: [{ name: 'text', type: 'string' }, { name: 'part', type: ['null', 'haiccing.testFixture.part'], default: null }] }
const PART = { type: 'record', name: 'haiccing.testFixture.part', fields: [{ name: 'n', type: 'long' }] }
const SCHEMAS = { 'haiccing/test-fixture/note': NOTE, 'haiccing/test-fixture/part': PART }
const REGISTRY = 'local/avro-registry'
// The registry's attachment stood in for, as its fixed writer builds it: the
// schema type's binary (a record of one string: the string's), base64.
const attached = (uri, text) => ({ name: uri, type: SCHEMA, content: Buffer.from(primitiveOf('avro/string').toBuffer(text)).toString('base64') })

// An mrepo in a work folder: its avro layer (and its link, unless none),
// the layers a request needs; the registry's folder beside it, its inbox
// there unless none.
async function mrepo (t, { link = true, inbox = true } = {}) {
  const work = mkdtempSync(join(tmpdir(), 'request-type-'))
  t.teardown(() => rmSync(work, { recursive: true, force: true }))
  const dir = join(work, 'mrepos', 'local', 'x')
  const backend = p2pgitBackend(join(dir, '.git'), { fs })
  await backend.init()
  const w = writer(backend)
  for (const b of ['main', 'protocols', 'avro']) await w.createLayer(b, `Create ${b}`, { author: AUTHOR })
  if (link) { const c = await w.change('avro'); await c.put(pathOf('/registry/link', 1762732800000), Buffer.from(JSON.stringify(record(LINK, 'haiccing/base-package-runtime/link', { uri: REGISTRY }, 1762732800000)))); await c.commit('Its link', { author: AUTHOR }) }
  const registry = join(work, 'mrepos', REGISTRY)
  if (inbox) mkdirSync(join(registry, 'haicc', 'inbox'), { recursive: true })
  const ctx = { work, dir, name: 'x', uri: 'local/x', backend, repo: openRepo(backend), writer: w }
  ctx.types = await typesOf(ctx.repo)
  for (const b of [PENDING, EXECUTE, DONE]) await ensure(ctx, b)
  return { ctx, registry }
}

// The registry stood in for: each request that arrives completed as the
// registry would (its schema attached by its type), or failed, or not at
// all; what arrived kept. -> { arrived, stop }
function standIn (registry, how = () => 'done') {
  const arrived = []
  const seen = new Set()
  const tick = setInterval(() => {
    for (const offset of inboxOf(registry).list({ ascending: true })) {
      if (seen.has(offset)) continue
      seen.add(offset)
      const req = inboxOf(registry).read(offset).value
      arrived.push(req)
      const uri = req.form.uri[1]
      const as = how(uri)
      if (as === 'silent') continue
      const done = as === 'done' && SCHEMAS[uri]
        ? returned(req, 'done', `${uri}: its schema.`, [attached(uri, JSON.stringify(SCHEMAS[uri]))])
        : returned(req, 'failed', `unknown type: ${uri} (not in the schema registry)`)
      outboxOf(registry).put(offset, requestRecord(OUTBOX, done, offset))
    }
  }, 20)
  return { arrived, stop: () => clearInterval(tick) }
}

test('a type requested: asked of the registry by a filled request, its schema written into the avro layer, held after; held, not asked again; what it names asked first, one commit', async (t) => {
  const { ctx, registry } = await mrepo(t)
  const r = standIn(registry)
  t.teardown(r.stop)
  t.alike(await requestTypes(ctx, ['haiccing/test-fixture/part']), ['haiccing/test-fixture/part'], 'requested: its URI said')
  const [asked] = r.arrived
  t.alike([asked.command, asked.form.protocol, asked.form.action, asked.form.uri, asked.from, asked.to, asked.reply], [null, 'avro-registry', 'get', ['main', 'haiccing/test-fixture/part'], 'local/x', REGISTRY, '/local/x/avro'], 'a filled request, no line: from this mrepo, to the registry, its reply non-null')
  const heldNow = await latest(ctx.repo, HELD)
  t.alike([heldNow.headers.valueType, JSON.parse(heldNow.value.types['haiccing/test-fixture/part'].text)], ['haiccing/base-component-avro-registry/held-types', PART], 'its schema in the avro layer: a record of the types held, by its URI, { text }')
  t.ok(ctx.types.type('haiccing/test-fixture/part'), 'held: ctx.types read again')
  t.alike([await requestTypes(ctx, ['haiccing/test-fixture/part']), r.arrived.length], [[], 1], 'held: not asked again, nothing dropped')
  t.alike(await requestTypes(ctx, []), [], 'none asked for: none')
  // a type naming another: the other asked first, both written in one commit
  const { ctx: other, registry: reg2 } = await mrepo(t)
  const r2 = standIn(reg2)
  t.teardown(r2.stop)
  const before = (await other.backend.listBranches()).find(([b]) => b === 'avro')[1]
  t.alike((await requestTypes(other, ['haiccing/test-fixture/note'])).sort(), ['haiccing/test-fixture/note', 'haiccing/test-fixture/part'], 'the type and the one it names, requested')
  const head = (await other.backend.listBranches()).find(([b]) => b === 'avro')[1]
  t.ok(other.types.type('haiccing/test-fixture/note') && head !== before, 'both held, written')
  const c = await other.backend.readCommit(head)
  t.alike([c.message.split('\n')[0], c.parents ?? c.parent], ['Types requested of the schema registry: haiccing/test-fixture/note, haiccing/test-fixture/part', c.parents ? [before] : before], 'in one commit, on what was there')
})

test('a type that cannot be had: no link, no inbox at the registry: failed at once, nothing dropped; no completion in time; the registry\'s failure; a named one failing, neither written', async (t) => {
  const none = await mrepo(t, { link: false })
  await t.exception(requestTypes(none.ctx, ['haiccing/test-fixture/part']), /type not held: haiccing\/test-fixture\/part \(no link to the schema registry here\)/, 'no link: failed at once')
  t.absent(inboxOf(none.registry).list().length, 'nothing dropped')
  const gone = await mrepo(t, { inbox: false })
  await t.exception(requestTypes(gone.ctx, ['haiccing/test-fixture/part']), /the schema registry is not reachable: no inbox at /, 'no inbox at the registry: failed at once')
  t.absent(existsSync(gone.registry), 'no folder made there')
  const quiet = await mrepo(t)
  const q = standIn(quiet.registry, () => 'silent')
  t.teardown(q.stop)
  await t.exception(requestTypes(quiet.ctx, ['haiccing/test-fixture/part'], { timeout: 0.3 }), /the schema registry did not complete the request in 0.3 s/, 'no completion in time: failed, said')
  const fails = await mrepo(t)
  const f = standIn(fails.registry, () => 'failed')
  t.teardown(f.stop)
  await t.exception(requestTypes(fails.ctx, ['haiccing/test-fixture/part']), /type not held: haiccing\/test-fixture\/part \(unknown type: haiccing\/test-fixture\/part/, 'the registry\'s failure: said')
  const half = await mrepo(t)
  const h = standIn(half.registry, uri => (uri === 'haiccing/test-fixture/part' ? 'failed' : 'done'))
  t.teardown(h.stop)
  await t.exception(requestTypes(half.ctx, ['haiccing/test-fixture/note']), /type not held: haiccing\/test-fixture\/part, named in haiccing\/test-fixture\/note/, 'a named one failing: the whole fails, said')
  t.is(await latest(half.ctx.repo, HELD), null, 'neither written: none held half')
})

test('one request for types at a time: two at once, the second asked after the first is written; the same type asked twice at once, requested once', async (t) => {
  const { ctx, registry } = await mrepo(t)
  const r = standIn(registry)
  t.teardown(r.stop)
  const [a, b] = await Promise.all([requestTypes(ctx, ['haiccing/test-fixture/part']), requestTypes(ctx, ['haiccing/test-fixture/part'])])
  t.alike([a, b, r.arrived.length], [['haiccing/test-fixture/part'], [], 1], 'the same at once: requested once, the second finding it held')
  const { ctx: c2, registry: reg2 } = await mrepo(t)
  const r2 = standIn(reg2)
  t.teardown(r2.stop)
  const order = []
  await Promise.all([
    requestTypes(c2, ['haiccing/test-fixture/part']).then(() => order.push(`part written, ${r2.arrived.length} asked`)),
    requestTypes(c2, ['haiccing/test-fixture/note']).then(() => order.push('note written'))
  ])
  t.alike(order, ['part written, 1 asked', 'note written'], 'two at once: one after the other, the second asked only after the first was written')
  t.ok(c2.types.type('haiccing/test-fixture/note'), 'both held')
})

test('the real pass: an action attaching a value of a type not held, its type requested through the runtime\'s requestTypes, the request done with the wrapper; the registry silent, the request failed after the timeout, said, and the next one done', async (t) => {
  const { ctx, registry } = await mrepo(t)
  await layer(ctx, 'protocols').put('note', {}, 'Activate note')
  ctx.protocols = { note: { actions: { attach: { uris: ['**'] }, say: { uris: ['**'] } } } }
  const actions = { note: { attach: async () => ({ message: 'Attached.', attachments: [{ name: 'a note', type: 'haiccing/test-fixture/part', value: { n: 7 } }] }), say: async () => 'Said.' } }
  ctx.requestTypes = uris => requestTypes(ctx, uris)
  const pass = async () => { await post(ctx); await request(ctx); await execute(ctx, { actions }); await request(ctx) }
  const run = async line => { const { name } = await internal(ctx, line); await pass(ctx); return (await layer(ctx, DONE).read(name)).value }
  const r = standIn(registry)
  const done = await run('note/attach .')
  r.stop()
  t.alike([done.returned.status, done.returned.attachments.map(a => a.type)], ['done', ['haiccing/test-fixture/part']], 'done, its attachment the wrapper by the type requested')
  t.ok(ctx.types.type('haiccing/test-fixture/part'), 'held from then on')
  // another mrepo, the registry silent: failed after the timeout; the next request taken in
  const quiet = await mrepo(t)
  const qctx = quiet.ctx
  await layer(qctx, 'protocols').put('note', {}, 'Activate note')
  qctx.protocols = ctx.protocols
  qctx.requestTypes = uris => requestTypes(qctx, uris, { timeout: 0.3 })
  const q = standIn(quiet.registry, () => 'silent')
  t.teardown(q.stop)
  const qpass = async () => { await post(qctx); await request(qctx); await execute(qctx, { actions }); await request(qctx) }
  const qrun = async line => { const { name } = await internal(qctx, line); await qpass(qctx); return (await layer(qctx, DONE).read(name)).value }
  const failed = await qrun('note/attach .')
  t.alike([failed.returned.status, failed.returned.message.split('\n')[1]], ['failed', 'type not held: haiccing/test-fixture/part (the schema registry did not complete the request in 0.3 s)'], 'the registry silent: failed after the timeout, said')
  t.is((await qrun('note/say .')).returned.status, 'done', 'the next request taken in and done')
})

test('a variant at a position, written into the avro layer by the runtime, an internal handler; removed by a null type', async (t) => {
  const { ctx } = await mrepo(t)
  t.alike(await variant(ctx, 'main/host', 'haiccing/base-package-runtime/link'), { type: 'haiccing/base-package-runtime/link' }, 'written')
  t.alike(JSON.parse((await ctx.repo.read('/avro/variants/main/host.json')).toString()), { type: 'haiccing/base-package-runtime/link' }, 'at its position, as it is addressed')
  t.is(await variant(ctx, 'main/host', null), null, 'removed')
  t.is(await ctx.repo.find('/avro/variants/main/host.json'), null, 'gone')
  t.is(await variant(ctx, 'main/host', null), null, 'none there: nothing done')
  await t.exception(variant(ctx, '../x', 'a/b/c'), /not a position: \.\.\/x/)
})

test('the registry\'s answer read by a fixed reader: its content, the schema type\'s binary, read as { text } by code made for it, no type held', (t) => {
  const text = JSON.stringify(NOTE)
  t.is(SCHEMA, 'haiccing/base-component-avro-registry/schema', 'the type the registry declares and attaches by')
  t.alike(schemaRead(attached('haiccing/test-fixture/note', text).content), { text }, 'read back: the schema\'s JSON text')
})
