// lay({ store, sources, target, into, clock }): a target package's list
// laid into a folder, the structure an mrepo is built from (README.md
// beside it).
import { mkdirSync, writeFileSync } from 'bare-fs'
import { join, dirname } from 'bare-path'
import { tick } from 'mycelium-topic-folder'
import { isRuntimeConfig, laying } from 'mrepo-base-request'
import { fetch, structureOf } from '../fetch/index.js'

// clock: a tick-like function giving the offsets of the records laid (the
// boot's from its fixed build time; the current time otherwise)
export function lay ({ store, sources, target, into, clock = () => tick() }) {
  // The target's list, in order, from its own structure.
  fetch({ store, sources, pkg: target })
  const listed = structureOf({ store, pkg: target })['packages/.layer.json']
  if (!listed) throw new Error(`${target} lists no packages (mrepo/packages/.layer.json)`)
  const parsed = JSON.parse(listed.toString())
  const list = parsed.packages || []
  // The package that defines the mrepo: the last in the list.
  const last = list[list.length - 1]
  // Each package's part, in order, a later file replacing an earlier one.
  const files = new Map()
  for (const pkg of list) {
    // a documentation package (docs in its manifest entry): no structure,
    // its READMEs only (extracted into the help layer)
    if (fetch({ store, sources, pkg }).docs) continue
    for (const [p, bytes] of Object.entries(structureOf({ store, pkg }))) {
      if (p.endsWith('README.md')) continue // documentation: the help layer's, never a layer's
      // runtime config from the last package only: a package's own counts
      // only when it is itself the one deployed
      if (isRuntimeConfig(p) && pkg !== last) continue
      files.set(p, bytes)
    }
  }
  // As they cross in, one rule (mrepo-base-request, laying): a laid
  // record stamped with its offset by the clock and written under it in
  // its topic's folder (its timestamp kept, when it was written in the
  // package); the hook files one record of the hooks topic; the rest as
  // they are, the variants among them.
  for (const [p, bytes] of laying(files, clock)) {
    mkdirSync(dirname(join(into, p)), { recursive: true })
    writeFileSync(join(into, p), bytes)
  }
  // (what it documents beyond its list, documents: store, is read from the
  // store by its info extraction: nothing of it placed here)
  if (parsed.documents !== undefined && parsed.documents !== 'store') throw new Error(`${target}: documents what? ${parsed.documents} (store)`)
  return { list }
}
