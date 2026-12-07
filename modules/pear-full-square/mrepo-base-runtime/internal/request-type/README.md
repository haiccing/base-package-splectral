# request-type

A type the mrepo needs and does not hold, requested of the schema registry through its link, kept in its `avro` layer.

A wait in the function call (`base-docs-vision`, "Mycelium", "Type
system"): the request that needs the type never sees it; the mrepo
waits meanwhile (a job's request waits in the job). The request for the
type is a request like any other, in the registry's request log.

## Signature

`requestTypes(ctx, uris, { timeout })`: the types a value written needs
(`mrepo-base-request`'s `needed`); `timeout` in seconds,
`TYPE_TIMEOUT` (10) by default. Bound by the runtime as
`ctx.requestTypes(uris)`, called by the execution where a value is
written (`mrepo-base-execute`).

## Returns

The URIs requested: each not held whole (resolvable, the types it names
included), with the types it names; none when all are held or none is
asked for. Then `ctx.types` is read again: the pass and a job convert by
it from then on.

## Errors

Each `type not held: <uri>`, then why:

- `(no link to the schema registry here)`: no record of the registry
  link's topic, `avro/registry/link` (the registry itself; a package
  whose setup carries none; a tombstone): at once.
- `(the schema registry is not reachable: no work folder)`, `(... no
  inbox at <folder>)` (no `<folder>/haicc/inbox`): at once, nothing dropped (a drop makes the inbox
  folder, and the registry's deploy would then be refused).
- `(the schema registry did not complete the request in <n> s)`.
- `(<the registry's message>)`: it failed there (`unknown type: ...`).
- `type not held: <B>, named in <A>`: a type it names cannot be had;
  the whole fails, nothing written.

## Also exported

- `TYPE_TIMEOUT`: 10, in seconds.
- `LINK`: `/avro/registry/link`, the topic of the registry link, its
  latest record's value a `link`, `{ uri }`, laid by the setup of the
  package that defines the mrepo.
- `oneAtATime(fn)`: the avro layer written by one at a time (the
  variants too).
- `SCHEMA`: `haiccing/base-component-avro-registry/schema`, the type of
  the schema the registry attaches (its package declares it).
- `schemaRead(content)`: the registry's answer read by a fixed reader,
  `{ text }`: an attachment's content, the base64 text of AVRO's binary
  of a `schema` (a record of one string, its binary the string's), read
  by code made for it, not by the types the mrepo holds.

## Design

- **Asked by a request, never by folder access**: `avro-registry/get`,
  a filled request (`uri: ['main', <uri>]`; a URI's characters never a
  command's words), from this mrepo to the link's, its reply
  `/<mrepo>/avro`, dropped into the registry's inbox, its completion
  waited for (`completed`); the schema its attachment, of the registry's
  type (`SCHEMA`), read by the fixed reader (`schemaRead`).
- **The registry's answer, a fixed structure** (`base-docs-avro`,
  "Build time and runtime apart"): read by code made for it, nothing
  preloaded, no type needed to read it; checked at build time against
  the registry's declared type, by compatibility, in the registry
  component's `types` test; a schema never changes under its URI, so
  the reader stays right.
- **Where the registry is**: `<work>/mrepos/<link's uri>`, mrepos side by
  side by their unique URIs.
- **The closure first, one commit**: what a type names is requested
  before anything is written, all of it then one new record of the
  types held (`mycelium-topic-folder`'s `update`, each `{ text }` by
  its URI), committed at once, so no
  type is ever held without what it names, across a restart too.
- **Committed as requested**, for now (the checkpoint rules later:
  `base-docs-package`, `mrepo/avro/`).
- **One at a time**: the pass and a job never write the `avro` layer at
  once; a URI asked twice at once is requested once.
- **Not here yet**: reading a value of a type not held (a value's
  getter cannot wait; no action reads one today).
