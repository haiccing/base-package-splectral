# types

The types a runtime's own mrepo holds, in its `avro` layer, for what its code does not know.

A runtime has its types from its own mrepo's `avro` layer, one topic,
`/avro/types`, its latest record a `held-types` (`base-docs-package`,
`mrepo/avro/`): a value whose type its data names (an attachment's
content) is read and written by them. None is laid in at deploy: what
the code knows it reads and writes by code made for it, checked at
build time (`base-docs-avro`, "Build time and runtime apart"). No
folder outside the mrepo is read, and no other mrepo.

## Signature

`typesOf(repo)`: the types of the mrepo whose repository this is, read
as its runtime starts.

## Returns

`{ type }`:

- `type(uri)`: the type of that name (`mycelium-avro`'s), made when
  first asked and kept; the types it refers to by name made first. One
  of AVRO's own, by its URI (`avro/string`, ...): a type every mrepo
  has, with no file in its layer.

## Errors

- A name that is no URI of a type: `not a type's name: <name>`.
- A type the mrepo does not hold: `type not held: <URI>`, with where it
  would be.
- A schema that is not JSON: `not a type's schema: <URI>`.
- A type that refers to a name with no URI: said, with the type.

## Also exported

- `HELD`, `HELD_TYPE`: `/avro/types`, the topic, and its value's type,
  `haiccing/base-component-avro-registry/held-types`.
- `refers(schema)`: the named types a schema refers to and does not
  define itself.

## Design

- **Read once, at start, and again after a type is requested**: a type
  is had without a read; a type never changes under its URI.
- **A type not held is refused here**; where a value is written by it,
  the runtime requests it of the schema registry first, through the link
  in the layer, and keeps what it gives (`request-type`).
- **A schema that fails leaves no name behind**: each is made beside
  what is known so far.
