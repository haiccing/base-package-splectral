# lay

Lays a target package's list into a folder: the structure an mrepo is built from.

The target package's `mrepo/packages/.layer.json` lists the packages the
mrepo is made of, in order. Each is fetched into the store, and its
`mrepo/` part is written into the folder, a later file replacing an
earlier one. Deploy uses it for a child; the boot component uses it for
the boot mrepo: one rule for every mrepo, the first included.

## Signature

`lay({ store, sources, target, into, clock })`

- `store`, `sources`: where packages are kept and where they come from.
- `target`: the package deployed, `<org>/<package>`.
- `into`: the folder written.
- `clock`: a tick-like function giving the offsets of the records laid:
  the current time by default (`mycelium-topic-folder`'s `tick`); the
  boot program's from its fixed build time, so every build lays the
  same records.

## Returns

`{ list }`: the packages laid in, in order. A list that documents
beyond itself (`"documents": "store"`) places nothing more: its info
extraction reads the store.

## Errors

- The target, or a package it lists, is in neither the store nor the
  sources.
- The target lists no packages.
- Its list documents anything but `store`: `documents what?`.

## Design

- **One rule** (`mrepo-base-request`, `laid`; `runtime/lay` the same):
  a package lays the files of the layers it brings, its variants among
  them (`avro/variants/<position>.json`), and laid records at any
  position.
- **Runtime config comes from the last package only**
  (`isRuntimeConfig`): what a package drops into the runtime layer (its
  hooks, its service state), the link to the schema registry
  (`avro/registry/`) and the links' index (`links/`) are laid in only
  for the last package in the list: the one that defines the mrepo. A
  protocol package's own counts only when it is itself the one
  deployed; the registry component carries no registry link, so the
  registry has none. A layer's own definition (`runtime/.layer.json`)
  is structure and comes from whichever package brings it.
- **Converted as it crosses in** (`laying`, in path order): a laid
  record (a JSON file that is a record not yet in its topic: a string
  `topic`, `offset` null, a string `headers.valueType`;
  `runtime/service-state/first.json`, `avro/registry/link/first.json`,
  `links/first.json`) is given its offset by the clock and written as
  `<its folder>/<13 digits>.json`, its timestamp kept, when it was
  written in the package; the hook files
  (`runtime/hooks/<transition>.haicc`) one record of the hooks topic,
  `/runtime/hooks/<13 digits>.json`, the document of the hooks by
  transition; every other file as it is.
- **A list ends with its own package**, so that the two say the same.
- **A documentation package**, marked `docs` in its manifest entry,
  brings no structure. READMEs are never laid in.
