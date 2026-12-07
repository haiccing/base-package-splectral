// install: an mrepo put in its folder from a target package's list; also
// origin, targetOf (README.md beside it).
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import { tmpdir } from 'bare-os'
import { build } from '../build/index.js'
import { parseSource } from '../fetch/index.js'
import { lay } from '../lay/index.js'
import { place } from '../place/index.js'
import { identityRecord, IDENTITY, manifestOf } from 'mrepo-base-request'
import { pathOf } from 'mycelium-topic-folder'

// A package is named fully qualified, <org>/<package>, always: no
// organisation is assumed (base-docs-haicc, "Platforms").
const QUALIFIED = /^[a-z][a-z0-9-]*\/[a-z0-9][a-z0-9.-]*$/
export const targetOf = name => {
  if (!QUALIFIED.test(String(name))) throw new Error(`not fully qualified: ${name} (<org>/<package>)`)
  return name
}

// Where this mrepo's packages come from: the store and the sources its
// packages manifest's latest record records.
// log: none (one read; install says what was laid, built and placed)
export async function origin (exec) {
  const mine = await manifestOf(exec)
  if (!mine?.store) throw new Error('no store: the mrepo\'s packages manifest names none')
  return { store: mine.store, sources: (mine.sources || []).map(parseSource), packages: (mine.packages || []).map(p => p.name) }
}

// (laid: what the caller changes in the structure laid in, before it is built)
export async function install (exec, { store, sources, target, dir, uri, laid = null }) {
  if (existsSync(dir)) throw new Error(`in the way: ${dir}`)
  // The target's list laid in: each package's mrepo/ part, in that order,
  // runtime config from the last only; built at its own place.
  const tmp = mkdtempSync(join(tmpdir(), 'install-'))
  try {
    const { list } = await exec.step('lay', r => `The list of ${target} laid: ${r.list.length} ${r.list.length === 1 ? 'package' : 'packages'}.`, async () => lay({ store, sources, target, into: tmp }))
    // Its identity, in its runtime layer (where it has one): its unique URI,
    // the first record of its identity topic, made now.
    if (existsSync(join(tmp, 'runtime', '.layer.json'))) {
      const rec = identityRecord(uri)
      mkdirSync(join(tmp, IDENTITY.slice(1)), { recursive: true })
      writeFileSync(join(tmp, pathOf(IDENTITY, rec.offset).slice(1)), JSON.stringify(rec, null, 2) + '\n')
    }
    if (laid) laid(tmp)
    mkdirSync(dirname(dir), { recursive: true })
    const { layers } = await exec.step('build', r => `Its repository built at ${dir}: ${Object.keys(r.layers).length} layers.`, () => build({ from: tmp, dir, setting: false }))
    const { packages } = await exec.step('place', r => `Its packages placed: ${r.packages.length}.`, () => place({ dir, store, sources, list }))
    return { package: target, packages: packages.map(p => p.name), layers }
  } finally { rmSync(tmp, { recursive: true, force: true }) }
}
