# test/

The tests of mrepo-base-runtime, a section per file, each test by its name.

## `program.js`

Shared by the tests, not a test itself. A program as `runtime/start` starts one: it writes its state, removes it as it ends, ends on SIGTERM.

## `program.test.js`

- programAt: a package by its path in the mrepo's folder; nothing outside it
- lay: a placed package's runtime config into the runtime layer, by the one rule: its hooks one record (the hooks document replaced), a laid record stamped; nothing else
- start and stop: a placed package's program, its own process, its state beside it, ended with its runtime

## `runtime.js`

Shared by the tests, not a test itself. The runtime from the command line, with no protocol of its own.

## `runtime.test.js`

- version: the module and its version
- a bad call: exit 2

## `types.test.js`

- the types an mrepo holds: read from its avro layer as its runtime starts; a type by its name, the types it names made with it
- an mrepo with no avro layer, or nothing in it: it holds none, AVRO's own still had

## `request-type.test.js`

- a type requested: asked of the registry by a filled request, its schema written into the avro layer, held after; held, not asked again; what it names asked first, one commit
- a type that cannot be had: no link, no inbox at the registry: failed at once, nothing dropped; no completion in time; the registry's failure; a named one failing, neither written
- one request for types at a time: two at once, the second asked after the first is written; the same type asked twice at once, requested once
- the real pass: an action attaching a value of a type not held, its type requested through the runtime's requestTypes, the request done with the wrapper; the registry silent, the request failed after the timeout, said, and the next one done
- a variant at a position, written into the avro layer by the runtime, an internal handler; removed by a null type
- the registry's answer read by a fixed reader: its content, the schema type's binary, read as { text } by code made for it, no type held
