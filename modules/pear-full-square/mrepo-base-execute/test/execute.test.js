import test from 'brittle'
import fs, { mkdtempSync, rmSync, mkdirSync, existsSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import { p2pgitBackend, openRepo, writer } from 'mycelium-git'
import { request, internal, drain, principals, ensure, drop, post, layer, requestRecord, asked, returned, outboxOf, inboxOf, AUTHOR, PENDING, EXECUTE, DONE, NONE, INBOX, OUTBOX } from 'mrepo-base-request'
import { nameOf } from 'mycelium-topic-folder'
import { execute, executed, failed, branchOf, LISTED } from '../index.js'
import { primitiveOf, typeOf } from 'mycelium-avro'

// Actions as a package would offer them, each saying what happened.
const leaf = uri => uri.at(-1).split('/').pop()
const actions = {
  note: {
    // a document written; with `twice`, in two local commits, the second undone
    put: async (exec, { uri, args: [text, how] }) => {
      exec.put(`main/${leaf(uri)}.txt`, Buffer.from(text))
      if (how === 'twice') { await exec.commit('first'); exec.put('main/second.txt', Buffer.from('x')); await exec.commit('second'); await exec.rollback() }
      exec.log('verbose', 'written', `Wrote ${leaf(uri)}.txt.`)
      return `Wrote ${leaf(uri)}.txt in main.`
    },
    get: async (exec, { uri }) => {
      const bytes = await exec.step('read', b => `Read ${leaf(uri)}.txt, ${b.length} bytes.`, () => exec.read(`main/${leaf(uri)}.txt`))
      exec.log('debug', 'bytes', `Its text: ${bytes}.`)
      return { message: `Read ${leaf(uri)}.txt.`, attachments: [{ name: 'the document', type: 'haiccing/base-package-note/text', at: `main/${leaf(uri)}.txt` }] }
    },
    many: async (exec) => { for (let i = 0; i <= LISTED; i++) exec.put(`main/many/${String(i).padStart(3, '0')}.txt`, Buffer.from('x')); return 'Wrote them.' },
    break: async (exec) => { exec.put('main/never.txt', Buffer.from('x')); await exec.commit(); throw new Error('the note cannot be written', { cause: new Error('no ink') }) },
    quiet: async () => null,
    old: async (exec) => { exec.log('info', 'old', { data: 1 }); return 'Said.' },
    // a command run in this execution, its answer its own
    both: async (exec, { args }) => { const r = await exec.run(args); exec.continuation('haicc . note/get a\n'); return `Ran it. It said: ${r.message}` },
    // sent on to the mrepo linked at y
    there: async (exec, { args }) => exec.forward({ at: 'y', mrepo: 'local/y', folder: 'mrepos/y', dir: join(exec.runtime.dir, 'mrepos', 'y') }, args),
    // data its product: attached as a value, by a type of AVRO's own
    attach: async (exec, { args: [how] }) => ({ message: 'Its text attached.', attachments: [how === 'misfit' ? { name: 'the text', type: 'avro/string', value: 5 } : how === 'unheld' ? { name: 'the text', type: 'haiccing/base-package-note/text', value: 'hello' } : { name: 'the text', type: 'avro/string', value: 'hello' }, ...(how === 'both' ? [{ name: 'where it is', type: 'avro/string', at: 'main/a.txt' }] : [])] }),
    // what another attached, read as a value; passed on as it was handed
    reads: async (exec, { args }) => { const r = await exec.run(args); return { message: `It attached ${r.attachments[0].name}: ${r.attachments[0].value}`, attachments: r.attachments } },
    // what another attached, passed on without reading it
    passes: async (exec, { args }) => { const r = await exec.run(args); return { message: 'Passed on.', attachments: r.attachments } },
    // a wrapper of a type not held here, passed on as it came
    carry: async () => ({ message: 'Carried.', attachments: [{ name: 'a peer', type: 'haiccing/base-package-rns/lookup-entry', content: 'AAE=', at: null }] }),
    // a misfit attached beside a write: nothing of it kept
    spoil: async (exec) => { exec.put('main/spoilt.txt', Buffer.from('x')); return { message: 'Wrote it.', attachments: [{ name: 'the text', type: 'avro/string', value: 5 }] } },
    // a job whose answer carries content that is no value of its type
    garbled: async (exec) => {
      if (exec.resumed) return 'Never here.'
      return exec.wait(async () => ({ message: 'Done.', attachments: [{ name: 'the text', type: 'avro/string', content: 'yA==' }] }))
    },
    // a job passing on a wrapper of a type not held here
    relay: async (exec) => {
      if (exec.resumed) return { message: 'Relayed.', attachments: exec.resumed.attachments }
      return exec.wait(async () => ({ message: 'Done.', attachments: [{ name: 'a peer', type: 'haiccing/base-package-rns/lookup-entry', content: 'AAE=', at: null }] }))
    },
    // a value of a type the mrepo does not hold (its type requested first); and a job's
    noted: async () => ({ message: 'Noted.', attachments: [{ name: 'the note', type: 'haiccing/x/note', value: { text: 'hi' } }] }),
    notedLater: async (exec) => {
      if (exec.resumed) return { message: 'Noted later.', attachments: exec.resumed.attachments }
      return exec.wait(async () => ({ message: 'Done.', attachments: [{ name: 'the note', type: 'haiccing/x/note', value: { text: 'later' } }] }))
    },
    // a job that attaches; resumed with its value
    job: async (exec) => {
      if (exec.resumed) return `The job attached: ${exec.resumed.attachments[0].value}`
      return exec.wait(async () => ({ message: 'Counted.', attachments: [{ name: 'the count', type: 'avro/long', value: 3 }] }))
    },
    // a job waited for, then a command sent on: one subrequest a request at a time
    twice: async (exec, { args }) => {
      if (exec.resumed) return exec.forward({ at: 'y', mrepo: 'local/y', folder: 'mrepos/y', dir: join(exec.runtime.dir, 'mrepos', 'y') }, args)
      return exec.wait(async () => 'Waited.')
    },
    // a job waited for, then said
    later: async (exec, { args: [how] }) => {
      if (exec.resumed) return exec.resumed.status === 'failed' ? `The job failed: ${exec.resumed.message}` : `The job ended. ${exec.resumed.message}`
      return exec.wait(async () => { if (how === 'badly') throw new Error('it broke'); return 'Three files copied.' })
    }
  }
}
const config = { uris: ['**'] }
// (both, there: commands that pass their words on)
const protocols = { note: { default: 'get', actions: Object.fromEntries(Object.keys(actions.note).map(a => [a, ['both', 'there', 'reads', 'passes'].includes(a) ? { ...config, command: true } : config])) } }
// what the mrepo holds, stood in for: nothing asked at the door, AVRO's own types by their URI
const types = { held: ['haiccing/base-package-runtime/record', 'haiccing/base-package-runtime/request'], valid: () => ({ valid: true }), type: uri => { const t = primitiveOf(uri); if (!t) throw new Error(`type not held: ${uri}`); return t } }

async function mrepo (t, name = 'x') {
  const work = mkdtempSync(join(tmpdir(), 'execute-'))
  t.teardown(() => rmSync(work, { recursive: true, force: true }))
  const dir = join(work, 'mrepos', 'local', name)
  const backend = p2pgitBackend(join(dir, '.git'), { fs })
  await backend.init()
  const ctx = { work, dir, name, uri: `local/${name}`, backend, repo: openRepo(backend), writer: writer(backend), protocols, types }
  // the runtime's ctx.respond, stood in for: a job's output queued in memory (drained by drain, in pass below)
  ctx.responses = []
  ctx.respond = (returned, key) => ctx.responses.push({ returned, key })
  for (const b of [PENDING, EXECUTE, DONE]) await ensure(ctx, b)
  for (const b of ['main', 'protocols']) await ctx.writer.createLayer(b, `Create ${b}`, { author: AUTHOR })
  return ctx
}
const heads = async ctx => Object.fromEntries(await ctx.backend.listBranches())
// (the jobs' outputs admitted by the runtime's own drain, mrepo-base-request's
// drain: each under the offset its job reserved, its key that offset)
const pass = async ctx => { await post(ctx); await drain(ctx); await request(ctx); await execute(ctx, { actions }); await request(ctx) }
// the mrepo's own: placed, executed, read from done
const own = async (ctx, line) => { const { name } = await internal(ctx, line); await pass(ctx); return (await layer(ctx, DONE).read(name)).value }
const lines = r => r.processing.log.map(e => [e.level, e.event, e.line.replace(/\d+ ms/g, 'N ms')])

test('execute: its action run on its own branches, squashed into each target; the request returned, done, with what the action says', async (t) => {
  const ctx = await mrepo(t)
  const before = (await heads(ctx)).main
  const r = await own(ctx, 'note/put a hello')
  t.alike(r.returned, { status: 'done', message: 'Wrote a.txt in main.', attachments: [] }, 'what the action says, its own words')
  t.is((await ctx.repo.read('/main/a.txt')).toString(), 'hello', 'in main')
  const squashed = await ctx.backend.readCommit((await heads(ctx)).main)
  t.alike(squashed.parents, [before], 'one commit in main, its only parent main as it was')
  t.ok(/: note put main\/a/.test(squashed.message), 'saying the request')
  t.alike(Object.keys(await heads(ctx)).filter(b => b.startsWith('execute/')), [], 'its execution branches squashed and removed')
  t.alike(r.processing.changed, [{ target: 'main', added: ['a.txt'], changed: [], removed: [] }], 'what it changed: a field, a target each')
  t.alike([r.processing.metrics.puts, r.processing.metrics.commits, r.processing.metrics.ms >= 0], [1, 1, true], 'its metrics: a field')
  t.alike(lines(r), [], 'at info nothing said beside them: a fact once')
  const twice = await own(ctx, 'note/put b hello twice')
  t.alike([twice.returned.status, twice.processing.changed], ['done', [{ target: 'main', added: ['b.txt'], changed: [], removed: [] }]], 'a local commit undone in the action: not in the target')
  const got = await own(ctx, 'note/get a --flags log=debug')
  t.alike(got.returned, { status: 'done', message: 'Read a.txt.', attachments: [{ name: 'the document', type: 'haiccing/base-package-note/text', content: null, at: 'main/a.txt' }] }, 'data its product: attached, by its type, where it is')
  t.alike(lines(got), [['verbose', 'note.get.read', 'Read a.txt, 5 bytes. (N ms; 1 read)'], ['debug', 'note.get.bytes', 'Its text: hello.']], 'its log as much as its flag asks: the action\'s entries under its name, a step measured behind its line')
  const many = await own(ctx, 'note/many .')
  t.alike([many.processing.changed[0].added.length, lines(many)], [LISTED, [['info', 'request.changed', `${LISTED + 1} paths changed in main: the first ${LISTED} listed.`]]], 'more than it lists of a target: said')
})

test('failed: what stopped it said, its causes; nothing of it kept; an action that says nothing, one that logs data', async (t) => {
  const ctx = await mrepo(t)
  const before = (await heads(ctx)).main
  const r = await own(ctx, 'note/break .')
  t.alike(r.returned, { status: 'failed', message: 'Failed, nothing of it kept.\nthe note cannot be written\ncaused by: no ink', attachments: [] }, 'the outcome first, then why, a fact a line')
  t.alike(lines(r), [['error', 'request.failed', 'the note cannot be written.\nCaused by: no ink.\nUndone: 1 commit, 1 put.']], 'in its log: what was undone')
  t.is((await heads(ctx)).main, before, 'main untouched')
  t.alike([r.processing.changed, r.processing.metrics.puts], [[], 1], 'nothing changed; its metrics still its own')
  t.alike((await own(ctx, 'note/quiet .')).returned.message, 'Failed, nothing of it kept.\nnothing said: note/quiet answers with what happened, in words', 'an action says what happened')
  t.alike((await own(ctx, 'note/old .')).returned.message, 'Failed, nothing of it kept.\nnot a log entry: note.old.old (what happened, said: a line)', 'a log entry is a line')
  t.alike((await own(ctx, 'note/nope .')).returned.message, 'Refused, nothing run.\nno action: note nope (attach, both, break, carry, garbled, get, job, later, many, noted, notedLater, old, passes, put, quiet, reads, relay, spoil, there, twice)', 'an action there is none of: refused')
})

test('from the inbox: nothing of activation, no gate for now: run, sent back', async (t) => {
  const ctx = await mrepo(t)
  const from = { from: 'terminal', reply: '/terminal' }
  const p = drop(ctx.dir, asked('note/put a hello', from))
  await pass(ctx)
  const back = outboxOf(ctx.dir).read(p)
  t.alike([back.offset, back.value.command, back.value.returned.status, back.value.returned.message], [p, 'note/put a hello', 'done', 'Wrote a.txt in main.'], 'the same request back, returned')
})

test('a command run in the execution: its answer its own, the flags in force with it; a continuation', async (t) => {
  const ctx = await mrepo(t)
  await own(ctx, 'note/put a hello')
  const r = await own(ctx, 'note/both . --flags log=verbose -- note/get a')
  t.alike([r.returned.status, r.returned.message], ['done', 'Ran it. It said: Read a.txt.'])
  t.alike(lines(r), [['verbose', 'note.get.read', 'Read a.txt, 5 bytes. (N ms; 1 read)']], 'its entries under its own name, as much as the flag in force asks')
  t.alike(r.processing.continuation, { at: '.', script: 'haicc . note/get a\n' }, 'what whoever asked goes on with')
  const bad = await own(ctx, 'note/both . note/get a --flags nope')
  t.alike(bad.returned.message, 'Failed, nothing of it kept.\nnot run: no flag: nope (container, feedback, help, layer, log, physical)', 'what its flags keep from being run: said, as at the door')
})

test('sent on: the command in a subrequest carrying its parent, the flags in force in its line; the principal waiting, resume false; its continuation back through the inbox: returned with the answer, the request it became linked', async (t) => {
  const ctx = await mrepo(t)
  const y = join(ctx.dir, 'mrepos', 'y')
  mkdirSync(join(y, 'haicc', 'inbox'), { recursive: true })
  const { name, number } = await internal(ctx, 'note/there . --flags log=debug -- note/get a')
  await pass(ctx)
  const [p] = await principals(ctx)
  const [there] = inboxOf(y).list()
  t.alike([p.number, p.request.processing.waiting, p.request.sent], [number, { resume: false }, { at: 'y', mrepo: 'local/y', folder: 'mrepos/y', offset: there }], 'how it continues, said on it; where its subrequest went, its confirmation there')
  const sent = inboxOf(y).read(there)
  t.alike([sent.topic, sent.value.command, sent.value.from, sent.value.to, sent.value.reply, sent.value.parent], ['/haicc/inbox', 'note/get a --flags log=debug --', 'local/x', 'local/y', '/local/y/haicc/outbox', { mrepo: 'local/x', number }], 'asked of the linked mrepo: its line, the flags that hold down a chain written into it; its parent this request; its answer to that mrepo\'s own outbox')
  t.alike(Object.keys(await heads(ctx)).filter(b => b.startsWith('execute/')), [branchOf(number, EXECUTE)], 'only its request branch left, by its number: nothing of it executed here')
  // the linked mrepo's part, stood in for: the request returned (its number there its own)
  const answer = { ...returned({ ...sent.value, number: 1 }, 'done', 'Read a.txt.', [{ name: 'the document', type: 'haiccing/base-package-note/text', content: 'CmhlbGxv' }]), processing: { ...sent.value.processing, log: [{ time: '2026-11-26T10:00:00.000Z', level: 'debug', event: 'note.get.bytes', line: 'Its text: hello.' }], metrics: { ms: 3, reads: 1, selects: 0, puts: 0, removes: 0, commits: 0 }, continuation: { at: 'z', script: 'true\n' } } }
  // the runtime's part, stood in for: picked up from the linked outbox, pushed on this inbox
  const back = drop(ctx.dir, answer)
  await pass(ctx)
  await pass(ctx)
  const r = (await layer(ctx, DONE).read(name)).value
  t.alike(r.returned, answer.returned, 'what was returned there: its own, what it attached carried as it is, its type not held here')
  t.alike([r.processing.waiting, r.sent, r.processing.continuation], [null, { at: 'y', mrepo: 'local/y', folder: 'mrepos/y', offset: there }, { at: 'y/z', script: 'true\n' }], 'waiting for nothing; the request it became linked: its mrepo, its offset there; its continuation seen from here')
  t.alike([r.processing.log, r.processing.metrics], [[], null], 'what happened to it there is that request\'s own, in that mrepo\'s request/done: not copied')
  t.alike([(await layer(ctx, DONE).read(nameOf(back))).value.returned.message, outboxOf(ctx.dir).has(back)], ['Read a.txt.', false], 'its continuation in done beside it, not sent back')
})

test('a job waited for: the request parked, the runtime free; its output queued under its parent, no folder; resumed with what the job returned', async (t) => {
  const ctx = await mrepo(t)
  for (const [how, said, output] of [['well', 'The job ended. Three files copied.', 'done'], ['badly', 'The job failed: it broke', 'failed']]) {
    const { name, number } = await internal(ctx, `note/later . ${how}`)
    await pass(ctx)
    const [p] = await principals(ctx)
    t.alike([p.request.processing.waiting, p.request.sent], [{ resume: true }, null], `${how}: parked, how it continues said on it: resumed`)
    await new Promise(resolve => setTimeout(resolve, 50))
    const offset = Number(ctx.responses[0]?.key)
    t.alike(ctx.responses.map(x => [x.returned.parent, x.returned.reply, x.returned.returned.status]), [[{ mrepo: 'local/x', number }, `/local/x/execute/${name}`, output]], `${how}: its output handed to the runtime as its promise ended, its parent this request, under the offset reserved`)
    await pass(ctx)
    t.alike(ctx.responses, [], `${how}: taken off the queue once admitted`)
    await pass(ctx)
    const r = (await layer(ctx, DONE).read(name)).value
    t.alike([r.returned.status, r.returned.message, r.processing.waiting], ['done', said, null], `${how}: its action run again with what the job returned`)
    const sub = await layer(ctx, DONE).read(nameOf(offset))
    t.alike([sub.key, sub.value.returned.status], [String(offset), output], `${how}: the subrequest's output in done too, under its own offset`)
  }
  t.absent(existsSync(join(ctx.dir, 'waiting')), 'no waiting box')
  const twice = await internal(ctx, 'note/twice . note/get a')
  await pass(ctx)
  await new Promise(resolve => setTimeout(resolve, 50))
  await pass(ctx); await pass(ctx)
  t.alike((await layer(ctx, DONE).read(twice.name)).value.returned.message, 'Failed, nothing of it kept.\nresumed already: no second subrequest', 'resumed, a second subrequest: refused, one a request at a time')
  // no runtime to hand its output to: the request fails, saying so
  delete ctx.respond
  const { name } = await internal(ctx, 'note/later . well')
  await pass(ctx)
  t.alike((await layer(ctx, DONE).read(name)).value.returned.message, 'Failed, nothing of it kept.\nno runtime to hand a job\'s output to (ctx.respond)', 'park without ctx.respond: failed, said')
})

test('attached: a value written as the wrapper, its content the value\'s bytes; handed to an action as a value; one that cannot be written fails the request whole', async (t) => {
  const ctx = await mrepo(t)
  const r = await own(ctx, 'note/attach . both')
  // (avro/string: its length, then its text: 0a 'hello')
  t.alike(r.returned, { status: 'done', message: 'Its text attached.', attachments: [{ name: 'the text', type: 'avro/string', content: Buffer.from([10, ...Buffer.from('hello')]).toString('base64'), at: null }, { name: 'where it is', type: 'avro/string', content: null, at: 'main/a.txt' }] }, 'in request/done: the wrapper, its content base64; a pointer kept')
  await layer(ctx, 'protocols').put('note', {}, 'Activate note')
  const o = drop(ctx.dir, asked('note/attach .', { from: 'terminal', reply: '/terminal' }))
  await pass(ctx)
  t.alike(outboxOf(ctx.dir).read(o).value.returned.attachments, [{ name: 'the text', type: 'avro/string', content: 'CmhlbGxv', at: null }], 'sent back as the wrapper')
  const read = await own(ctx, 'note/reads . note/attach .')
  t.alike([read.returned.message, read.returned.attachments], ['It attached the text: hello', [{ name: 'the text', type: 'avro/string', content: 'CmhlbGxv', at: null }]], 'a command run in the execution: what it attached handed as a value; passed on, the wrapper again')
  for (const [how, why] of [['misfit', 'caused by: invalid "string": 5'], ['unheld', 'caused by: type not held: haiccing/base-package-note/text']]) {
    const bad = await own(ctx, `note/attach . ${how}`)
    t.alike([bad.returned.status, bad.returned.message, bad.returned.attachments], ['failed', `Failed, nothing of it kept.\nnot attached: the text (${how === 'misfit' ? 'avro/string' : 'haiccing/base-package-note/text'})\n${why}`, []], `${how}: the request failed whole, the place said`)
  }
  const wrapperIn = { name: 'a peer', type: 'haiccing/base-package-rns/lookup-entry', content: 'AAE=', at: null }
  t.alike((await own(ctx, 'note/passes . note/carry .')).returned.attachments, [wrapperIn], 'a wrapper of a type not held here, through exec.run: passed on untouched')
  t.ok(/value not read: a peer \(type not held/.test((await own(ctx, 'note/reads . note/carry .')).returned.message), 'its value refused to the action that asks for it, said')
  t.alike((await own(ctx, 'note/passes . note/attach .')).returned.attachments, [{ name: 'the text', type: 'avro/string', content: 'CmhlbGxv', at: null }], 'one held here, handed as a value and passed on: carried as it came')
  const before = (await heads(ctx)).main
  const spoilt = await own(ctx, 'note/spoil .')
  t.alike([spoilt.returned.status, (await heads(ctx)).main, spoilt.processing.changed], ['failed', before, []], 'a misfit beside a write: failed, nothing of it kept')
  for (const [line, check] of [['note/garbled .', r => t.alike([r.returned.status, r.returned.message.split('\n').slice(0, 2)], ['failed', ['Failed, nothing of it kept.', 'what the job returned: not read: the text (avro/string)']], 'a job\'s answer that cannot be read: the request failed, said; the runtime goes on')], ['note/relay .', r => t.alike(r.returned.attachments, [wrapperIn], 'a job passing on a wrapper of a type not held here: carried untouched')]]) {
    const q = await internal(ctx, line)
    await pass(ctx)
    await new Promise(resolve => setTimeout(resolve, 50))
    await pass(ctx); await pass(ctx)
    check((await layer(ctx, DONE).read(q.name)).value)
  }
  const j = await internal(ctx, 'note/job .')
  await pass(ctx)
  await new Promise(resolve => setTimeout(resolve, 50))
  await pass(ctx); await pass(ctx)
  t.alike((await layer(ctx, DONE).read(j.name)).value.returned.message, 'The job attached: 3', 'a job waited for: what it attached written as the wrapper, handed back as a value')
})

test('a type its value needs and the mrepo does not hold: requested first (ctx.requestTypes), then written by it, in the pass and in a job; none asked when held or for a wrapper passed on; its failure fails the request', async (t) => {
  const ctx = await mrepo(t)
  await layer(ctx, 'protocols').put('note', {}, 'Activate note')
  const NOTE = typeOf({ type: 'record', name: 'haiccing.x.note', fields: [{ name: 'text', type: 'string' }] })
  const asked = []
  // the runtime's stood in for: what it is asked recorded; the type then held (ctx.types replaced, as the runtime does)
  ctx.requestTypes = async uris => { asked.push(uris); if (uris.includes('haiccing/x/note')) ctx.types = { ...types, type: u => (u === 'haiccing/x/note' ? NOTE : types.type(u)) } }
  const done = await own(ctx, 'note/noted .')
  t.alike([asked, done.returned.status, done.returned.attachments.map(a => [a.name, a.type, a.content])], [[['haiccing/x/note']], 'done', [['the note', 'haiccing/x/note', Buffer.from(NOTE.toBuffer({ text: 'hi' })).toString('base64')]]], 'asked for the type before the value is written; written by it')
  asked.length = 0
  await own(ctx, 'note/noted .')
  await own(ctx, 'note/passes . note/carry .')
  t.alike(asked, [[], []], 'held: none asked; a wrapper passed on: none')
  // in a job: requested where the job writes it
  ctx.types = types
  asked.length = 0
  const { name } = await internal(ctx, 'note/notedLater .')
  await pass(ctx)
  await new Promise(resolve => setTimeout(resolve, 50))
  await pass(ctx); await pass(ctx)
  const later = (await layer(ctx, DONE).read(name)).value
  t.alike([asked[0], later.returned.status, later.returned.attachments.map(a => [a.type, a.content])], [['haiccing/x/note'], 'done', [['haiccing/x/note', Buffer.from(NOTE.toBuffer({ text: 'later' })).toString('base64')]]], 'a job: the type requested in the job, its value written by it')
  // the request for it failing: the request failed, said
  ctx.types = types
  ctx.requestTypes = async uris => { if (uris.length) throw new Error('type not held: haiccing/x/note (the schema registry is not reachable: no inbox)') }
  const bad = await own(ctx, 'note/noted .')
  t.alike([bad.returned.status, bad.returned.message.split('\n')], ['failed', ['Failed, nothing of it kept.', 'type not held: haiccing/x/note (the schema registry is not reachable: no inbox)']], 'its failure: the request failed, why said')
})

test('executed: a request returned elsewhere handed over as execute hands one; failed: a runtime\'s error in the request executing', async (t) => {
  const ctx = await mrepo(t)
  const a = await internal(ctx, 'note/get a')
  await request(ctx)
  const [p] = await principals(ctx)
  await executed(ctx, a.name, requestRecord(`/${EXECUTE}`, returned(p.request, 'done', 'Done elsewhere.'), Number(a.name)))
  await request(ctx)
  t.is((await layer(ctx, DONE).read(a.name)).value.returned.message, 'Done elsewhere.')
  const b = await internal(ctx, 'note/get a')
  await request(ctx)
  t.alike(await failed(ctx, 'the store is closed'), [b.name])
  await request(ctx)
  const r = (await layer(ctx, DONE).read(b.name)).value
  t.alike([r.returned.status, r.returned.message, r.processing.log.map(e => [e.level, e.event, e.line])], ['failed', 'Failed: the runtime\'s pass over it.\nthe store is closed', [['error', 'runtime.failed', 'the store is closed']]])
  t.alike(await failed(ctx, 'again'), [], 'none executing: none')
  t.alike(r.form.flags, NONE)
  t.is(nameOf(Number(b.name)), b.name)
})
