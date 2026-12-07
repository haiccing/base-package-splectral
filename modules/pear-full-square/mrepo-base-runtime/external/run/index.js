// run: runtime/run . packages/<org>/<package>/<target>, an entry of a
// package the mrepo has linked, through that package's dispatcher
// (README.md beside it). What it runs is its first argument, a URI from the
// mrepo's root; the request's URI is where it is executed.
import { existsSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'bare-fs'
import crypto from 'bare-crypto'
import { tmpdir } from 'bare-os'
import { join } from 'bare-path'
import { pathToFileURL } from 'bare-url'
import { relative } from 'mycelium-uri'
import { manifestOf } from 'mrepo-base-request'

// The package and its target (a path inside the package: /test/validate).
function target (subject) {
  const m = relative(subject).match(/^packages\/([^/]+)\/([^/]+)(\/.*)?$/)
  if (!m) throw new Error(`not a package's entry: ${subject} (packages/<org>/<package>/<target>)`)
  return { pkg: `${m[1]}/${m[2]}`, target: m[3] ?? '/' }
}

export async function run (exec, { args: [subject, ...args] = [] }) {
  if (subject === undefined || subject === '') throw new Error('missing argument: target')
  const { pkg, target: t } = target(subject)
  if (t === '/run') throw new Error(`not run here: ${subject} (a package's program)`)
  // a document that may not be there: null then; one that is no document: an error
  const read = async p => {
    const bytes = await exec.find(p)
    if (bytes === null) return null
    try { return JSON.parse(bytes.toString()) } catch (err) { throw new Error(`not a document: ${p}`, { cause: err }) }
  }
  // its packages manifest's latest: its packages by name, as the in-situ
  // tests read them
  const manifest = await manifestOf(exec)
  const listed = Object.fromEntries((manifest?.packages ?? []).map(({ name, ...p }) => [name, p]))
  if (!listed[pkg]) throw new Error(`not a package of this mrepo: ${pkg}`)
  const bundle = join(exec.runtime.dir, 'packages', `${pkg}.bundle`)
  if (!existsSync(bundle)) throw new Error(`its bundle missing: ${bundle}`)
  const dispatcher = await import(pathToFileURL(bundle).href)
  if (typeof dispatcher.run !== 'function') throw new Error(`${pkg} has no dispatcher`)
  const dryRun = args.includes('dry-run')
  // the in-situ tests: which mrepo (MREPO), which package (PACKAGE), and the
  // mrepo's state handed over (SITU: a file, removed after): its info as
  // extracted, its layers, its packages manifest (its packages, the sources
  // it records), each linked bundle's hash
  const situ = mkdtempSync(join(tmpdir(), 'situ-'))
  let r
  try {
    const linked = {}
    for (const p of Object.keys(listed)) {
      const f = join(exec.runtime.dir, 'packages', `${p}.bundle`)
      linked[p] = existsSync(f) ? { sha256: crypto.createHash('sha256').update(readFileSync(f)).digest('hex') } : null
    }
    writeFileSync(join(situ, 'situ.json'), JSON.stringify({
      info: { index: await read('/info/index.json'), packages: await read('/info/packages.json'), problems: await read('/info/problems.json') },
      layers: (await exec.runtime.branches()).filter(b => !b.startsWith('execute/')),
      packages: listed,
      sources: manifest?.sources ?? [],
      linked
    }))
    exec.log('debug', 'situ', `Its state handed over: ${Object.keys(listed).length} packages listed, ${Object.values(linked).filter(Boolean).length} linked.`)
    r = await exec.step('run', x => `Ran ${t} of ${pkg}${dryRun ? ', dry' : ''}${x?.units ? `: ${x.units.length} units` : ''}.`, () => dispatcher.run(t, { dryRun, env: { MREPO: exec.runtime.dir, PACKAGE: pkg, SITU: join(situ, 'situ.json') } }))
  } finally { rmSync(situ, { recursive: true, force: true }) }
  if (dryRun) return [`Would run at ${t} of ${pkg}, nothing run:`, ...(Array.isArray(r) ? r : Object.keys(r ?? {}))].join('\n')
  if (t === '/protocol' || t === '/deploy') return `${pkg} offers at ${t}: ${Object.keys(r).filter(k => k !== 'default').join(', ')}.`
  // a test's result: said, a unit a line; one that failed fails the request
  const n = c => (c ? `${c.passed} of ${c.total}` : 'no')
  const units = (r.units || []).map(u => `${u.unit}: ${u.ok ? 'passed' : 'failed'}, ${n(u.tests)} tests, ${n(u.asserts)} asserts${(u.failures || []).map(f => `\n  not ok: ${typeof f === 'string' ? f : [f.test, ...(f.died ? ['ended with no result'] : []), ...(f.asserts || []).map(a => `${a.message}${a.actual != null || a.expected != null ? ` (actual ${a.actual ?? '-'}, expected ${a.expected ?? '-'})` : ''}`)].join(' | ')}`).join('')}`)
  const bad = (r.units || []).filter(u => !u.ok).length
  if (!r.ok) throw new Error([`the tests at ${t} of ${pkg} did not pass: ${bad} of ${units.length} units failed`, ...units].join('\n'))
  return [`Passed: ${t} of ${pkg}, ${units.length} ${units.length === 1 ? 'unit' : 'units'}.`, ...units].join('\n')
}
