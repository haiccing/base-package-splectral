// place: an mrepo's packages put in place; also storeOf (README.md beside it).
import fs from 'bare-fs'
import { join } from 'bare-path'
import { p2pgitBackend, writer } from 'mycelium-git'
import { next, nameOf } from 'mycelium-topic-folder'
import { MANIFEST, MANIFEST_TYPE } from 'mrepo-base-request'
import { fetch, put } from '../fetch/index.js'

const author = { name: 'mrepo-boot', email: 'mrepo-boot@localhost' }

export async function place ({ dir, store, sources, list }) {
  const mine = join(dir, 'packages')
  const packages = []
  for (const pkg of list) {
    const entry = fetch({ store, sources, pkg })
    // Into the mrepo, each individually: the bundle and each of its addons.
    put(join(store, `${pkg}.bundle`), join(mine, `${pkg}.bundle`))
    for (const a of entry.addons) put(join(store, 'addons', a), join(mine, 'addons', a))
    packages.push({ name: pkg, sha256: entry.sha256, id: entry.id ?? null, entries: entry.entries ?? [], addons: entry.addons })
  }
  // (their types: the schema registry's, loaded from the sources,
  // avro-registry/load)
  // The packages manifest, its topic's next record (a package-manifest,
  // base-package-boot's type): the packages in deploy order, their hashes
  // (not the bytes), the sources used and the store. Appended at each
  // place, a repeat too (identical records allowed).
  const rec = next(MANIFEST, MANIFEST_TYPE, { packages, sources: sources.map(x => `folder:${x.path}`), store })
  const c = await writer(p2pgitBackend(join(dir, '.git'), { fs })).change('packages')
  await c.put(`${MANIFEST.slice('/packages'.length)}/${nameOf(rec.offset)}.json`, Buffer.from(JSON.stringify(rec, null, 2) + '\n'))
  await c.commit(`Packages in place: ${list.join(', ')}`, { author })
  return { packages }
}

export const storeOf = work => join(work, 'packages')
