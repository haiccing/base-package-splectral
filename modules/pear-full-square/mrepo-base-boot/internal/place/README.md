# place

Puts an mrepo's packages in place and appends their manifest to its packages layer.

Each listed package is fetched into the store, then hard linked into
`<dir>/packages/`, the bundle and each addon individually: the mrepo runs
only what is registered for it.

## Signature

`place({ dir, store, sources, list })`: `sources` as `parseSource`
returns them; `list` the packages, `<org>/<package>`.

## Returns

`{ packages: [{ name, sha256, id, entries, addons }] }`, in deploy
order: the packages manifest's (`/packages/manifest`, a
`package-manifest`, base-package-boot's type: its packages, the
sources, the store), its next record appended and committed at each
place, a repeat too (identical records allowed: `base-docs-avro`,
"Offsets independent of commits").

## Errors

Those of `fetch`.

## Also exported

- `storeOf(work)`: the work folder's package store, `<work>/packages`.
