# shortcut

Says where a node's sources are recorded and where a shortcut leads.

A shortcut is a node whose data originates elsewhere: another mrepo, linked
at that position. Its sources are in `main`, beside its node's document,
in `.shortcuts.json`. Only the mrepo that owns a shortcut knows it is
one.

## Signature

`linkOf(exec, position, entry)`, async: `position` as written at `main`
(`host`); `entry` one of its sources, `{ mrepo, link }`; `exec` reads
the links layer (`exec.select`, `exec.read`) and names this mrepo's folder
(`exec.runtime.dir`).

## Returns

The shortcut as a command is sent on to it:

```
{ at, mrepo, ..., folder, dir }
```

- `mrepo`: the linked mrepo's unique URI.
- `folder`: its folder, relative to this mrepo's, as its link says it
  (`../local/host`); `null` when it has no link here.
- `dir`: the same, absolute, when the context names this mrepo's folder.

## Design

- **Where it leads is read from the links layer**, the mrepo's own, one
  topic, the index (`/links`, its value a `link-index`, `{ links }`,
  the runtime package's type): every link of the mrepo, each with its
  mount point (`mount`: `main/host`, `avro/registry/link`) and its data
  from there, read from its latest record; a shortcut's link the one of
  `main`'s whose key the shortcut names: everything this machine knows
  of the linked mrepo. None: not reachable from here. `main` holds what
  is needed to show a link.
- **The index changed by an array of changes** (`relink`), each by its
  mount point's URI: a deploy adds its link, a teardown removes it; the
  new record returned, the caller writing it (`base-docs-package`,
  `mrepo/links`).
- **Only the link in main.** A shortcut is a node with a list of its
  sources; one is in use for now, the first.
- **Own shortcuts only.** An mrepo knows its own. Those of a linked
  mrepo are not visible from here.

## Also exported

- `shortcutOf(position)`: the list's path, `main/<position>/.shortcuts.json`,
  for a position as written at `main`. `SHORTCUTS`: the file's name.
- `shortcutsAt(exec, position)`: the sources recorded there, `[]` when
  it has none.
- `MAIN`: `main`, the layer positions are in.
- `LINKS`: `/links`, the layer's topic, the index. `LINK_TYPE`,
  `LINK_INDEX_TYPE`: its types' URIs, the runtime package's `link` and
  `link-index`. `links(reader)`: every link, the latest record's (none,
  or a tombstone: `[]`). `linked(exec, key)`: a link of `main`'s by its
  key, `null` when there is none. `relink(reader, changes)`: the index
  changed, `[{ key: <mount>, value: <link> }]`, a value `null` removing
  it; the new record (`mycelium-topic-folder`'s `next`) returned for the
  caller to write. `NODE`: `.node.json`.
- `swarmOf(uri)`: the swarm of a unique URI, its first segment, `local`
  when it has none. `LOCAL`: `local`, the namespace of the mrepos in
  none.
- `namespaceOf(uri)`: the namespace of a unique URI, a path: all of it
  but its name (`swarm-1`, `haiccing/base-package-crud/howto/query`),
  `local` when it has none.
- `uriOf(parent, name)`: the unique URI of an mrepo linked at a name, in
  its parent's namespace.
