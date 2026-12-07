// The package's dispatcher, its bundle's main (generated: tools/lib/dispatcher.js).
// run(target, { dryRun }): every entry, by path. Started as the program
// (bare <package>.bundle [target] ..., or bare main.js from its folder):
// the target (a known path; else /run, every argument run.js's). Imported:
// nothing runs. Docs: haiccing/base-docs-package, test/README.md.
import os from './modules/node_modules/bare-os/index.js'
import { URL } from './modules/node_modules/bare-url/index.js'
import { spawn } from './modules/node_modules/bare-subprocess/index.js'

// The entry points.
const ENTRIES = {
  "/run": () => import("./run.js"),
  "/protocol": () => import("./protocol.js"),
}
// The test units, each run in one process: the package's tests, each
// carried module's unit tests.
const UNITS = {
  "/test/code": () => Promise.all([import("./test/code/run.js")]),
  "/test/info": () => Promise.all([import("./test/info/run.js")]),
  "/test/info-in-situ": () => Promise.all([import("./test/info-in-situ/run.js")]),
  "/test/mounted": () => Promise.all([import("./test/mounted/run.js")]),
  "/test/mrepo": () => Promise.all([import("./test/mrepo/run.js")]),
  "/test/mrepo-in-situ": () => Promise.all([import("./test/mrepo-in-situ/run.js")]),
  "/test/package": () => Promise.all([import("./test/package/run.js")]),
  "/test/modules/pear-full-square/mrepo-base-boot": () => Promise.all([import("./modules/pear-full-square/mrepo-base-boot/test/build.test.js"), import("./modules/pear-full-square/mrepo-base-boot/test/deploy.test.js")]),
  "/test/modules/pear-full-square/mrepo-base-execute": () => Promise.all([import("./modules/pear-full-square/mrepo-base-execute/test/execute.test.js")]),
  "/test/modules/pear-full-square/mrepo-base-info": () => Promise.all([import("./modules/pear-full-square/mrepo-base-info/test/info.test.js")]),
  "/test/modules/pear-full-square/mrepo-base-request": () => Promise.all([import("./modules/pear-full-square/mrepo-base-request/test/boxes.test.js"), import("./modules/pear-full-square/mrepo-base-request/test/check.test.js"), import("./modules/pear-full-square/mrepo-base-request/test/pass.test.js"), import("./modules/pear-full-square/mrepo-base-request/test/request.test.js")]),
  "/test/modules/pear-full-square/mrepo-base-runtime": () => Promise.all([import("./modules/pear-full-square/mrepo-base-runtime/test/program.test.js"), import("./modules/pear-full-square/mrepo-base-runtime/test/request-type.test.js"), import("./modules/pear-full-square/mrepo-base-runtime/test/runtime.test.js"), import("./modules/pear-full-square/mrepo-base-runtime/test/types.test.js")]),
  "/test/modules/pear-full-square/mrepo-base-xpath": () => Promise.all([import("./modules/pear-full-square/mrepo-base-xpath/test/xpath.test.js")]),
  "/test/modules/pear-full-square/mycelium-avro": () => Promise.all([import("./modules/pear-full-square/mycelium-avro/test/avro.test.js")]),
  "/test/modules/pear-full-square/mycelium-container-document": () => Promise.all([import("./modules/pear-full-square/mycelium-container-document/test/documents.test.js")]),
  "/test/modules/pear-full-square/mycelium-git": () => Promise.all([import("./modules/pear-full-square/mycelium-git/test/bundle.test.js"), import("./modules/pear-full-square/mycelium-git/test/engines.test.js"), import("./modules/pear-full-square/mycelium-git/test/hyperdrive.test.js"), import("./modules/pear-full-square/mycelium-git/test/isogit.test.js"), import("./modules/pear-full-square/mycelium-git/test/mixed.test.js"), import("./modules/pear-full-square/mycelium-git/test/native.test.js"), import("./modules/pear-full-square/mycelium-git/test/p2pgit.test.js"), import("./modules/pear-full-square/mycelium-git/test/split.test.js")]),
  "/test/modules/pear-full-square/mycelium-topic-folder": () => Promise.all([import("./modules/pear-full-square/mycelium-topic-folder/test/record.test.js"), import("./modules/pear-full-square/mycelium-topic-folder/test/stream.test.js")]),
  "/test/modules/pear-full-square/mycelium-uri": () => Promise.all([import("./modules/pear-full-square/mycelium-uri/test/names.test.js"), import("./modules/pear-full-square/mycelium-uri/test/relative.test.js"), import("./modules/pear-full-square/mycelium-uri/test/uri.test.js")]),
  "/test/modules/pear-full-square/mycelium-value": () => Promise.all([import("./modules/pear-full-square/mycelium-value/test/value.test.js")]),
  "/test/modules/pear-full-square/mycelium-value-avro": () => Promise.all([import("./modules/pear-full-square/mycelium-value-avro/test/avro.test.js")]),
  "/test/modules/pear-full-square/mycelium-value-json": () => Promise.all([import("./modules/pear-full-square/mycelium-value-json/test/json.test.js")]),
  "/test/modules/pear-full-square/mycelium-xpath": () => Promise.all([import("./modules/pear-full-square/mycelium-xpath/test/query.test.js"), import("./modules/pear-full-square/mycelium-xpath/test/xpath.test.js")]),
  "/test/modules/pear-full-square/mycelium-xpath-physical": () => Promise.all([import("./modules/pear-full-square/mycelium-xpath-physical/test/offset-files.test.js"), import("./modules/pear-full-square/mycelium-xpath-physical/test/physical.test.js")]),
  "/test/modules/pear-full-square/p2p-mrepo": () => Promise.all([import("./modules/pear-full-square/p2p-mrepo/test/contract.test.js"), import("./modules/pear-full-square/p2p-mrepo/test/local.test.js"), import("./modules/pear-full-square/p2p-mrepo/test/mrepo.test.js")]),
  "/test/modules/pear-full-square/p2p-replicate": () => Promise.all([import("./modules/pear-full-square/p2p-replicate/test/replicate.test.js")]),
  "/test/modules/pear-full-square/p2p-store": () => Promise.all([import("./modules/pear-full-square/p2p-store/test/store.test.js")]),
  "/test/modules/pear-full-square/pkgm-base-check": () => Promise.all([import("./modules/pear-full-square/pkgm-base-check/test/mrepo.test.js"), import("./modules/pear-full-square/pkgm-base-check/test/package.test.js"), import("./modules/pear-full-square/pkgm-base-check/test/patterns.test.js"), import("./modules/pear-full-square/pkgm-base-check/test/rules.test.js"), import("./modules/pear-full-square/pkgm-base-check/test/tests.test.js")]),
  "/test/modules/pear-full-square/splectral-server": () => Promise.all([import("./modules/pear-full-square/splectral-server/test/server.test.js"), import("./modules/pear-full-square/splectral-server/test/typed.test.js")]),
}
// The test sets: their tests by name (modules: every module's unit tests).
const SETS = {"/test/full":["mounted","info","code","mrepo","package","modules"],"/test/validate-in-situ":["info-in-situ","mrepo-in-situ"],"/test/validate":["mounted","info","code","mrepo","package"]}

// What a target runs: its units (a set, /test/modules, a unit); null: none.
export function expand (target) {
  if (UNITS[target]) return [target]
  if (target === '/test/modules') return Object.keys(UNITS).filter(u => u.startsWith('/test/modules/'))
  if (SETS[target]) return SETS[target].flatMap(n => expand(`/test/${n}`) ?? [])
  return null
}

// The program to start a unit with: this bundle, else this main.js (its folder).
const bundle = import.meta.url.includes('.bundle/') ? import.meta.url.slice(0, import.meta.url.indexOf('.bundle/') + '.bundle'.length) : null
export const self = new URL(bundle ?? import.meta.url).pathname

export async function run (target = '/run', { dryRun = false, print = null, env = null } = {}) {
  if (target === '/') {
    const all = [...Object.keys(ENTRIES), ...Object.keys(SETS), ...(Object.keys(UNITS).some(u => u.startsWith('/test/modules/')) ? ['/test/modules'] : []), ...Object.keys(UNITS)]
    if (dryRun) return all
    throw new Error('/ is not run: name an entry (a dry run lists them)')
  }
  if (ENTRIES[target]) return dryRun ? [target] : ENTRIES[target]()
  const units = expand(target)
  if (!units) throw new Error(`no such entry: ${target}`)
  if (dryRun) return units
  return runUnits(target, units, { print, env })
}

// brittle's summary: '# tests = a/b pass', '# asserts = c/d pass'. A
// failed test: '# <name>' heading it, its failed asserts indented below
// ('    not ok n - message', its YAML block after: actual, expected),
// then 'not ok n - name' at the top level. Each failure a record, so its
// reader acts on it exactly: { test, asserts: [{ message, actual,
// expected }], died? }; died: the test ended with no result line (a
// throw, a timeout), its failed asserts kept. A value on its key's line
// or on the more indented lines after it (an array, an object, a text
// block), joined, cut to 200 characters.
export function summary (tap) {
  const count = re => { const m = tap.match(re); return m ? { passed: Number(m[1]), total: Number(m[2]) } : null }
  const lines = tap.split('\n')
  const failures = []
  let test = null
  let failed = []
  const close = died => { if (failed.length || died === false) failures.push({ test: test ?? '(a test not named)', asserts: failed, ...(died ? { died: true } : {}) }); failed = [] }
  const stop = j => j >= lines.length || /^\s*(?:not )?ok \d+/.test(lines[j]) || /^\s*\.\.\.\s*$/.test(lines[j]) || /^# /.test(lines[j])
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    const a = l.match(/^(\s+)not ok \d+ - (.*?)(?: # (?:time = .*|todo.*|skip.*))?$/i)
    if (a) {
      const assert = { message: a[2], actual: null, expected: null }
      const indent = a[1].length + 2
      for (let j = i + 1; !stop(j); j++) {
        const m = lines[j].match(/^(\s+)(actual|expected):(?: (.*))?$/)
        if (!m || m[1].length !== indent) continue
        const inline = (m[3] ?? '').trim()
        const more = []
        for (let k = j + 1; !stop(k) && lines[k].match(/^\s*/)[0].length > indent; k++) more.push(lines[k].trim())
        assert[m[2]] = [inline === '|' || inline === '>' || inline === '|-' ? '' : inline, ...more].filter(Boolean).join(' ').slice(0, 200)
      }
      failed.push(assert)
      continue
    }
    const h = l.match(/^# (.*)$/)
    if (h && !/^# (?:tests|asserts|pass|fail|time|ok|not ok)\b/.test(l)) { close(true); test = h[1]; continue }
    if (/^ok \d+/.test(l)) { failed = []; test = null; continue }
    if (/^not ok \d+/.test(l)) {
      test = l.replace(/^not ok \d+ - /, '').replace(/ # time = .*$/, '')
      close(false)
      test = null
    }
  }
  close(true)
  return { tests: count(/^# tests = (\d+)\/(\d+)/m), asserts: count(/^# asserts = (\d+)\/(\d+)/m), failures }
}
// A failure said in a line: its test, then each failed assert with its
// values; died said.
export const failureLine = f => typeof f === 'string' ? f : [f.test, ...(f.died ? ['(ended with no result: a throw or a timeout)'] : []), ...f.asserts.map(a => `${a.message}${a.actual !== null || a.expected !== null ? ` (actual ${a.actual ?? '-'}, expected ${a.expected ?? '-'})` : ''}`)].join(' | ')

// The units, each its own process (bare <program> <unit>), in order: the
// result { target, ok, units: [{ unit, ok, tests, asserts, failures }] }.
// A floating instance: from a bundle, the package expanded into a temporary
// folder (its files; each native addon put back where require.addon looks,
// from the addons beside the bundle; the links to our modules by name), its
// main.js the program the units run with; removed after. From the
// package's folder: none needed.
export async function instantiate () {
  if (!bundle) return { program: self, remove: () => {} }
  const fs = await import('./modules/node_modules/bare-fs/index.js')
  const { default: Bundle } = await import('./modules/node_modules/bare-bundle/index.js')
  const path = await import('./modules/node_modules/bare-path/index.js')
  const file = new URL(bundle).pathname
  const b = Bundle.from(fs.readFileSync(file))
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'package-'))
  for (const key of Object.keys(b.files)) {
    fs.mkdirSync(path.dirname(path.join(dir, key)), { recursive: true })
    fs.writeFileSync(path.join(dir, key), b.read(key))
  }
  const platform = `${os.platform()}-${os.arch()}`
  // an addon resolved for several platforms: a condition each (its os, its
  // arch), this one chosen, as Bare chooses when it runs the bundle
  const pick = v => {
    if (typeof v === 'string' || !v) return v || null
    for (const [k, w] of Object.entries(v)) if (k === os.platform() || k === os.arch() || k === 'default') { const r = pick(w); if (r) return r }
    return null
  }
  for (const [from, map] of Object.entries(b.resolutions)) {
    for (const to of Object.values(map)) {
      const addon = pick(to?.addon)
      if (!addon || !from.startsWith('/modules/node_modules/')) continue
      const parts = from.slice('/modules/node_modules/'.length).split('/')
      const pkg = parts[0].startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
      const name = JSON.parse(b.read(`/modules/node_modules/${pkg}/package.json`)).name.replace('/', '+')
      const target = path.join(dir, 'modules', 'node_modules', pkg, 'prebuilds', platform, `${name}.bare`)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.copyFileSync(path.join(path.dirname(file), addon.replace(/^\/\.\.\//, '')), target)
    }
  }
  const mods = path.join(dir, 'modules')
  for (const org of fs.readdirSync(mods).filter(n => n !== 'node_modules')) {
    if (!fs.statSync(path.join(mods, org)).isDirectory()) continue
    for (const mod of fs.readdirSync(path.join(mods, org))) {
      const pj = path.join(mods, org, mod, 'package.json')
      if (!fs.existsSync(pj)) continue
      const link = path.join(mods, 'node_modules', JSON.parse(fs.readFileSync(pj, 'utf8')).name)
      if (!fs.existsSync(link)) { fs.mkdirSync(path.dirname(link), { recursive: true }); fs.symlinkSync(path.relative(path.dirname(link), path.join(mods, org, mod)), link) }
    }
  }
  return { program: path.join(dir, 'main.js'), remove: () => fs.rmSync(dir, { recursive: true, force: true }) }
}

// env: added to each unit's environment (runtime run: MREPO, the mrepo's
// directory, and PACKAGE, for the in-situ tests).
export async function runUnits (target, units, { program = null, print = null, env = null } = {}) {
  const instance = program ? { program, remove: () => {} } : await instantiate()
  try { return await runEach(target, units, instance.program, print, env) } finally { instance.remove() }
}

async function runEach (target, units, program, print, extra) {
  const env = extra ? { ...Object.fromEntries(os.getEnvKeys().map(k => [k, os.getEnv(k)])), ...extra } : undefined
  const results = []
  for (const u of units) {
    if (print) print(`# ${u}`)
    results.push(await new Promise(resolve => {
      const child = spawn(os.execPath(), [program, u], { stdio: ['ignore', 'pipe', 'pipe'], ...(env ? { env } : {}) })
      let out = ''
      child.stdout.on('data', d => { out += d; if (print) for (const l of d.toString().split('\n')) if (l) print(l) })
      child.stderr.on('data', d => { out += d })
      // a unit that reports no summary ran no test: not a pass (one that has
      // nothing to test says so: a dummy, reported as 0 of 0)
      child.on('exit', code => { const s = summary(out); if (!s.tests) s.failures.push({ test: 'no test ran: no summary reported', asserts: [] }); resolve({ unit: u, ok: code === 0 && !s.failures.length, ...s }) })
    }))
  }
  return { target, ok: results.every(r => r.ok), units: results }
}

// Started as the program: this bundle, or this main.js, is what Bare was started with.
const started = Bare.argv[1] ? new URL(Bare.argv[1], `file://${os.cwd()}/`).href : null
if (started && (started === (bundle ?? import.meta.url))) {
  const target = Bare.argv[2]
  if (target && UNITS[target]) await UNITS[target]() // a unit: its tests here, brittle's report, its exit code
  else if (target && (target === '/' || expand(target) || ENTRIES[target] && target !== '/run')) {
    const dryRun = Bare.argv.includes('--dry-run')
    const r = await run(target, { dryRun, print: line => console.log(line) })
    if (dryRun || target === '/protocol' || target === '/deploy') console.log(JSON.stringify(dryRun ? r : Object.keys(r)))
    else { console.log(JSON.stringify(r)); Bare.exitCode = r.ok ? 0 : 1 }
  } else if (ENTRIES['/run']) await run('/run')
}
