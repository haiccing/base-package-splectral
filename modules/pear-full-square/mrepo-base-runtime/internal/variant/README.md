# variant

The variant at a position, written into the mrepo's `avro` layer by the runtime: an internal handler.

The `avro` layer is closed to requests (`base-docs-package`, `mrepo`,
"The request realm is external facing"): what a request's action needs
there it asks of the runtime. A deploy that creates a link at its mount
point registers the link's type there (`avro/variants/main/host.json`,
`{ "type": "haiccing/base-package-runtime/link" }`), and its teardown
removes it.

## Signature

`variant(ctx, position, type)`: bound by the runtime as
`ctx.variant(position, type)`, read by an action as
`exec.runtime.variant`. `position` as it is addressed (`main/host`);
`type` a type's URI, or null to remove it.

## Returns

The variant written, `{ type }`; null when removed, or when none was
there to remove (nothing done).

## Errors

- A position that is none (empty, `.`, `..`): `not a position: <position>`.

## Also exported

- `VARIANTS`: `/avro/variants`.

## Design

- **One commit a change**, on the `avro` layer by the runtime's writer,
  one at a time with the types requested (`request-type`,
  `oneAtATime`).
- **Not undone by a request's failure**: the action that wrote it
  removes it on its own undoing (the deploy's).
