import test from 'brittle'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import { fileURLToPath } from 'bare-url'
import { tmpdir } from 'bare-os'
import Bundle from 'bare-bundle'
import { runtimeLay, runtimeStart, runtimeStop, programAt, programState, launchProgram } from '../index.js'

// An execution as the actions see it: the mrepo's folder, what was put.
const execIn = dir => {
  const puts = {}
  return { puts, runtime: { dir }, log () {}, step: (name, sum, fn) => fn(), put: (p, b) => { puts[p] = b.toString() } }
}
const folder = () => mkdtempSync(join(tmpdir(), 'program-'))

const here = join(dirname(fileURLToPath(import.meta.url)), '..')

test('programAt: a package by its path in the mrepo\'s folder; nothing outside it', (t) => {
  const p = programAt('/m', 'splectral/packages/splectral/base-component-help-viewer')
  t.is(p.bundle, '/m/splectral/packages/splectral/base-component-help-viewer.bundle')
  t.is(p.state, '/m/splectral/packages/splectral/base-component-help-viewer.state.json')
  t.is(programAt('/m', 'a/b.bundle').path, 'a/b', '.bundle left out')
  t.exception(() => programAt('/m', ''), /missing argument: package/)
  t.exception(() => programAt('/m', '../x'), /not a package in the mrepo's folder/)
  t.exception(() => programAt('/m', '/etc/x'), /not a package in the mrepo's folder/)
})

test('lay: a placed package\'s runtime config into the runtime layer, by the one rule: its hooks one record (the hooks document replaced), a laid record stamped; nothing else', async (t) => {
  const dir = folder()
  try {
    const b = new Bundle()
    b.write('/mrepo/runtime/hooks/start.haicc', Buffer.from('runtime/start . a/b\n'))
    b.write('/mrepo/runtime/hooks/stop.haicc', Buffer.from('runtime/stop . a/b\n'))
    b.write('/mrepo/runtime/service-state/first.json', Buffer.from(JSON.stringify({ topic: '/runtime/service-state', key: null, offset: null, timestamp: '2026-11-30T00:00:00.000Z', headers: { valueType: 'haiccing/base-package-service/service-state' }, value: { state: 'booted' } })))
    b.write('/mrepo/runtime/.layer.json', Buffer.from('{}'))
    b.write('/mrepo/runtime/README.md', Buffer.from('# runtime'))
    b.write('/mrepo/avro/registry/link/first.json', Buffer.from('{}'))
    b.write('/mrepo/packages/.layer.json', Buffer.from('{}'))
    mkdirSync(join(dir, 'a'), { recursive: true })
    writeFileSync(join(dir, 'a', 'b.bundle'), b.toBuffer())
    const exec = execIn(dir)
    t.is(await runtimeLay(exec, { args: ['a/b'] }), 'Laid the runtime config of a/b into the runtime layer: 3 files.', 'what it says it did')
    const puts = Object.keys(exec.puts).sort()
    t.is(puts.length, 2, 'two records')
    const hooks = JSON.parse(exec.puts[puts.find(p => p.startsWith('/runtime/hooks/'))])
    t.alike([hooks.topic, hooks.headers.valueType, hooks.value], ['/runtime/hooks', 'haiccing/base-package-runtime/hooks', { hooks: { start: { text: 'runtime/start . a/b\n' }, stop: { text: 'runtime/stop . a/b\n' } } }], 'the hooks: one record, the document by transition')
    const state = JSON.parse(exec.puts[puts.find(p => p.startsWith('/runtime/service-state/'))])
    t.ok(Number.isInteger(state.offset) && puts.includes(`/runtime/service-state/${String(state.offset).padStart(13, '0')}.json`), 'a laid record stamped, under its offset')
    t.absent(puts.some(p => p.startsWith('/avro')), 'no avro: closed to requests')
    t.absent(exec.puts['/runtime/.layer.json'], 'not the layer\'s own definition')
    t.absent(exec.puts['/packages/.layer.json'], 'nothing of another layer')
    await t.exception(runtimeLay(exec, { args: ['a/none'] }), /no package there/)
    const c = new Bundle()
    c.write('/mrepo/packages/.layer.json', Buffer.from('{}'))
    writeFileSync(join(dir, 'a', 'c.bundle'), c.toBuffer())
    await t.exception(runtimeLay(exec, { args: ['a/c'] }), /nothing to lay/)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('start and stop: a placed package\'s program, its own process, its state beside it, ended with its runtime', async (t) => {
  const dir = folder()
  try {
    mkdirSync(join(dir, 'a'), { recursive: true })
    const exec = execIn(dir)
    await t.exception(runtimeStart(exec, { args: ['a/none'] }), /no package there/)
    // (the program: test/program.js in the bundle's place, launched as start launches it)
    const p = programAt(dir, 'a/p')
    const s = await launchProgram({ bundle: join(here, 'test', 'program.js'), dir, state: p.state })
    t.ok(s?.pid > 0, 'started: its state written')
    t.is(s.dir, dir, 'handed the mrepo\'s folder')
    t.is(s.runtime, Bare.pid, 'and the runtime it ends with')
    writeFileSync(p.bundle, '')
    t.is(await runtimeStart(exec, { args: ['a/p'] }), `The program of a/p is running already, pid ${s.pid}: left as it is.`, 'start: running already, said')
    t.is(await runtimeStop(exec, { args: ['a/p'] }), `Ended the program of a/p, pid ${s.pid} (SIGTERM).`, 'stop: ended, said')
    t.absent(existsSync(p.state), 'its state gone')
    t.absent(programState(p.state))
    t.is(await runtimeStop(exec, { args: ['a/p'] }), 'The program of a/p was not running: nothing ended.', 'none running: said')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
