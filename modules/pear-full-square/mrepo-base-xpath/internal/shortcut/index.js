// shortcut: a node whose data originates elsewhere, another mrepo linked at
// its position: where its sources are recorded, and where it leads
// (README.md beside it).
import { join } from 'bare-path'
import { ROOT } from 'mycelium-uri'
import { latest, next } from 'mycelium-topic-folder'

// The layer positions are in: where the outside stands.
export const MAIN = 'main'

// A position's shortcuts, in main beside the node's document, hidden (a
// name starting with a dot is no URI's): host -> main/host/.shortcuts.json.
// A list: each entry a source the node's data comes from, { mrepo, link }:
// its unique URI and its link's key: what is needed to show the link,
// nothing local to a machine (that is in the links layer, by that key).
export const SHORTCUTS = '.shortcuts.json'
export const shortcutOf = position => `main/${position === ROOT ? '' : `${position}/`}${SHORTCUTS}`
// The sources recorded at a position: its list, [] when it has none.
// log: none (a read of one small file; its callers say what they found)
export const shortcutsAt = async (exec, position) => {
  const bytes = await exec.find(shortcutOf(position))
  if (bytes === null) return []
  let list
  try { list = JSON.parse(bytes.toString()) } catch (err) { throw new Error(`not a list of shortcuts: ${shortcutOf(position)}`, { cause: err }) }
  return Array.isArray(list) ? list : []
}

// A node is a folder holding its document under this name: hidden (no URI
// has a name starting with a dot), and what keeps the folder in git.
export const NODE = '.node.json'

// The links: a layer of every mrepo, for its own use, one topic, the index
// (/links): each record's value a link-index, { links: [...] }, every link
// of the mrepo, each a link with its mount point (mount: main/host,
// avro/registry/link) and its data from there: which mrepo (uri), its
// shortcut's key (key), the position in main that links to it (at), where
// it is (folder: relative to this mrepo's own folder), how it came about,
// the package it came from, what runs it. A shortcut in main names its
// link by its key: main holds what is needed to show a link, the index
// everything to manage it. Laid by the package that defines the mrepo (its
// setup's links); a deploy adds its link, a teardown removes it.
export const LINKS = '/links'
export const LINK_TYPE = 'haiccing/base-package-runtime/link'
export const LINK_INDEX_TYPE = 'haiccing/base-package-runtime/link-index'
// Every link of the mrepo, the index's latest (none, or a tombstone: []).
// log: none (reads only; its callers say what they found)
export const links = async reader => (await latest(reader, LINKS))?.value?.links ?? []
// A link of a shortcut in main, by its key: null when there is none (the
// shortcuts' readers take main's links only).
// log: none (one read; its callers say what they found)
export async function linked (exec, key) {
  if (typeof key !== 'string' || !key) return null
  return (await links(exec)).find(l => l.key === key && l.mount?.startsWith(`${MAIN}/`)) ?? null
}
// The index changed by an array of changes, each by its mount point's URI,
// { key: <mount>, value: <link> }, a value null removing it: the latest
// read, each link at its mount replaced, added or removed; -> the new
// record (next), for the caller to write (pathOf(LINKS, offset)).
// log: none (reads only; the caller writes it and says what it did)
export async function relink (reader, changes) {
  let all = await links(reader)
  for (const { key, value } of changes) {
    all = all.filter(l => l.mount !== key)
    if (value) all.push({ ...value, mount: key })
  }
  return next(LINKS, LINK_INDEX_TYPE, { links: all })
}

// The swarm of a unique URI: its first part; local when it has none (the
// mrepos in no swarm: the boot mrepo, a host).
export const LOCAL = 'local'
export const swarmOf = uri => (typeof uri === 'string' && uri.includes('/') ? uri.split('/')[0] : LOCAL)

// The namespace of a unique URI: all of it but its name, a path (a swarm,
// a how-to's org/package/howto/name); local when it has none.
export const namespaceOf = uri => (typeof uri === 'string' && uri.includes('/') ? uri.slice(0, uri.lastIndexOf('/')) : LOCAL)

// The unique URI of an mrepo linked at a name, by the mrepo that links it:
// in the same namespace.
export const uriOf = (parent, name) => `${namespaceOf(parent)}/${name}`

// A shortcut as a command is sent on to it: its entry (the first source:
// one in use for now) and where it leads on this machine, read from its
// link's record: the linked mrepo's folder, relative to this mrepo's and
// absolute (when the context names this mrepo's folder); none when it has
// no record here: not reachable from here.
// log: none (one read; its callers say what they found)
export async function linkOf (exec, position, entry) {
  const dir = exec.runtime?.dir ?? exec.dir ?? null
  const folder = (await linked(exec, entry.link))?.folder ?? null
  return { at: position, ...entry, folder, dir: dir && folder ? join(dir, folder) : null }
}
