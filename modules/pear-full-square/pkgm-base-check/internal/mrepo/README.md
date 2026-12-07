# mrepo

Checks the integrity of a package's mrepo side: its structure, its protocols, what it carries.

## Signature

- `checkStructure(pkg)`: its `mrepo/` part; among it, that its list of
  packages ends with the package itself (the last package of a list
  defines the mrepo), and that its hooks are in their place,
  `runtime/hooks/<transition>.haicc`, a file a transition, each line a
  command; and that every name it lays in is a URI's name, and then
  data, or hidden, a name starting with a dot, and then one of those
  there are (`mycelium-uri`, `HIDDEN`): the hidden-name rule, enforced. And
  that a layer that streams (`haicc/inbox`, `haicc/outbox`, `request/done`)
  declares its structure in its `.layer.json`: explicit, always; one
  that declares none is a folder. And that the `avro` layer is brought
  by the runtime package alone (its `.layer.json`); a package lays its
  variants there (`avro/variants/<position>.json`, each `{ type }`, one
  rule: `mrepo-base-request`, `laid`; which layers it brings is not
  checked); no package lays types there (`avro/types/`: nothing is
  preloaded); a package with a list may lay the link to the schema
  registry there, `avro/registry/link/first.json`, a laid record, and
  nothing else. And that a runtime topic a package lays (any
  `mrepo/runtime/<folder>/` but `hooks/`), and the registry link's,
  hold laid records only, each the first of its topic, stamped with its
  offset as it is laid (`mrepo-base-request`, `laying`): a JSON object, its `topic` a string,
  its `offset` null, its value's type in `headers.valueType`, a `value`
  (a package's files checked by this rule of its own, not by shared
  code); `mrepo/runtime/identity/` refused (the identity is made at
  deploy).
- `checkProtocol(pkg)`: its `protocol.js`, imported; asynchronous. Among
  it, that every action is a documented method: the function mounted is
  the one `external/<action>/` of a carried module exports, its README
  with `Signature`, `Returns`, `Errors`, and `Arguments` where the config
  names any.
- `checkCarried(pkg)`: its `package.json` and `modules/third-party.json`
  against what is there.

`pkg` is the package's folder.

## Returns

`[{ check, detail }]`: `check` is `structure`, `protocol` or `carried`;
none expected.

## Also exported

- `leaves(root)`: the leaves of a structure, each folder holding a
  `.layer.json`, by its path.
- `contributions(root)`: the files it adds to layers it does not define.
