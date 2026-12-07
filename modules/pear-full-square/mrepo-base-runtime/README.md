# mrepo-base-runtime

The mrepo runtime: the always-on process that runs an mrepo's protocols.

It holds the mrepo's store as its single writer, serves its local connection
(`status`, `stop`, `decommission`), and fires the protocols in turn over their data states.
Before the mrepo is operational, it places its own requests, such as
its help's extraction, and takes none from the inbox. Its own package offers the `runtime`
protocol.
Other protocols come from the linked packages. It is started from the
mrepo's own packages: `bare
<dir>/packages/haiccing/base-package-runtime.bundle <dir>`.

## Links

- [external](external/)
- [internal](internal/)
- [test](test/)

## Design

- `index.js`: the library. No protocol is built in: every action comes
  from a package. `test/runtime.js`: a command line for the tests, with no
  protocol of its own.
- The protocols its linked packages offer (`protocolsOf`): each package
  of its packages manifest's latest (`/packages/manifest`) with a
  `protocol` entry, imported from its
  `packages/` (the bundle's dispatcher, `run('/protocol')`: nothing else
  runs on import): its actions, and its configs, which the check reads
  (`ctx.protocols`).
- Boot: the protocol protocol opened by the runtime itself, its own
  request; then its boot hook (the hooks topic's latest record,
  `/runtime/hooks`, its `boot`), a line a
  request of its own (internal, standing at `main`), one after the
  other; until they are done it takes nothing else from the inbox. The
  runtime names no other protocol: what is activated at boot is the
  hook's (the activations only: an mrepo's setup is its service's
  `initialise`).
- **Commission**: after the boot hook, its `commission` hook, the same
  way, its lines the mrepo's
  own: what the mrepo does once deployed, as its package says (its
  components deployed, each commissioned by its own; its service
  initialised, started). At every start: the runtime starts at a deploy
  and stops at a teardown, and a runtime started again (a restart, a
  replica's with its container) runs it again; its lines are idempotent
  (`base-docs-hdlc`, "Every action is idempotent"): a deploy of what is
  there is a warning, a service in its state already runs its hook again.
  Nothing records it. Its state in the status, `commission`:
  `none` (no hook), `pending`, `running`, `done`, `failed` with the line
  that failed and why; the inbox is open while it runs.
- **Decommission**: asked over its connection (`decommission`) by a
  teardown, before it stops the runtime: its `decommission` hook's lines
  run, the answer when they are done (`{ ok, decommission: none | done }`,
  or `{ ok: false, error }`, the line that failed).
- A line of a hook, the mrepo's own (`ctx.own`): queued, placed by the
  next pass as an internal request, the request returned waited for in
  `request/done`.
- A job's output (`ctx.respond(returned, key)`, called by
  `mrepo-base-execute`'s `park` as the job's promise ends): a request
  returned, queued in memory and admitted by the next pass into
  `request/pending/default` as the mrepo's own (origin internal), under
  the offset the job reserved, its key that offset: its parent's
  continuation, by its `parent`. The pass admits them by `mrepo-base-request`'s
  `drain`, the one drain: taken off the queue only once admitted; the
  runtime woken. The runtime the one writer still. A job runs in the
  runtime's memory, and its output stays queued in memory until
  admitted: after a restart its parent waits for ever, a known issue
  (`base-docs-hdlc`, `known-issues`). The waiting request timing
  out is the `execute` layer's housekeeping, not built.
- The types its own mrepo holds (`ctx.types`, `typesOf(repo)`), in its
  `avro` layer, one topic (`/avro/types`, the latest record a
  `held-types`, each type's schema by its URI), read once as
  it starts, and again after a type is requested: for what its code does
  not know, a value whose type its data names (an attachment's content).
  None laid in at deploy: the record, the request, an attachment's
  wrapper and the registry's answer are read and written by code made
  for them, checked against their declared types at build time
  (`base-docs-avro`, "Build time and runtime apart"); nothing is checked
  by a type where it is read (internal is trusted). A type a value
  written needs and the mrepo does not hold is requested of the schema
  registry through its link (`ctx.requestTypes`,
  `internal/request-type`), its answer read by a fixed reader
  (`schemaRead`).
- **The variant at a position, an internal handler** (`ctx.variant`,
  `internal/variant`): written into the mrepo's `avro` layer by the
  runtime, `avro/variants/<position>.json`, `{ type }`; removed by a
  null type. The `avro` layer is closed to requests: a deploy's link at
  its mount point calls it (`exec.runtime.variant`, `base-docs-package`,
  `mrepo`, "The request realm is external facing").
- Its unique URI, `<swarm>/<peer>`, a path, read from its identity
  topic's latest record (`/runtime/identity`, written at deploy) as it
  starts; its name where it has none. It is
  how the mrepo is addressed: its requests', a reply to its plane
  outbox (`/<uri>/haicc/outbox`); its boxes' records' topics are the
  plane's positions (`/haicc/inbox`, `/haicc/outbox`). In its status:
  `repository.uri`.
- Its own package's protocols, passed in by its `run.js` (`run({ own })`;
  its bundle not imported again): `runtime run`, the method `external/run/`.
  `runtime/run .
  packages/<org>/<package><target> [dry-run]`: a linked package's
  entry through its dispatcher, its tests above all (a floating instance of
  the package, each unit its own process); what it says: passed, a line a
  unit; a unit that failed fails the request, said the same way. `/protocol`, `/deploy`: the names offered.
  `/run` refused (a package's program, not run inside the runtime).
  `runtime/start . <path>` and `runtime/stop . <path>`: a package's
  program beside the mrepo, its own process, ended with the runtime
  (`internal/program`); `runtime/lay . <path>`: a package's runtime
  config laid into the runtime layer by the one rule a setup is laid by
  (`mrepo-base-request`, `laying`), its hooks one record: the second half of a
  deploy, for a platform (`<path>` a package placed in the mrepo's
  folder, by its path there). Without `service` (no `runtime/service-state` topic): no
  gate, and the runtime keeps running until stopped.
- An mrepo by its directory (`run({ repo })`, as `ask`, `start`, `open`):
  `<work>/mrepos/<name>`, on the filesystem storage, its socket
  `<repo>/runtime.sock`, else (too long for a Unix socket: nested children)
  a short path in the temporary folder named by the directory's hash
  (several mrepos in one work folder); its own folder its working place
  (`dir`: its inbox folder, `haicc/inbox`, its packages); started from
  its own `packages/` (`start({ repo })`: `bare <repo>/packages/haiccing/
  base-package-runtime.bundle <repo>`).
- Its repository opened by the setting beside it (`<work>/mrepo.json`):
  `git`, a standalone repository on native git (`<work>/mrepos/<name>/.git`,
  bare); `filesystem`, p2p-git's hybrid with every layer on the filesystem (the same
  folder, no Corestore: the boot mrepo); `p2p` (the default), the host's
  repository over its Corestore and disk side. The same protocols on all.
- A pass fires the protocols in turn over their data states: the way
  back (below), while the inbox is open; on the
  p2p host (and on `filesystem`) the inbox folder's new files committed, the request protocol (`mrepo-base-request`), the
  execute protocol (`mrepo-base-execute`). It runs until it is stopped: a parent's teardown
  stops its child's.
- **The way back** (the human: "The answer of the subrequest must find
  its way back to the mrepo inbox as a continuation request"; "a runtime
  process to put it on the submrepo inbox, 'listening' on outbox"): for
  each request waiting here on a subrequest sent on, its `sent` gives the
  linked mrepo's outbox (`folder`) and the confirmation (`offset`); the
  completed request there under it, whose `parent` is the waiting
  request, is pushed on this mrepo's inbox, the one plane's
  (`ctx.submit`), as any request is. The stage runs first in the pass,
  only while the inbox is open, so a push and its admission (the intake,
  the parent's continuation) are one pass; only for a waiting request
  with no continuation yet in pending or on its branch: pushed once.
  A boot hook line that sends a command on hangs the boot: a known
  issue (`base-docs-hdlc`, `known-issues`).
- **A pass is made when something arrives**, not on a clock. The inbox
  folder (`<dir>/haicc/inbox`) is watched, and so is the outbox folder
  (`haicc/outbox`) of each linked mrepo a request here waits for (by its
  `sent.folder`), the listening of the way back: a file
  written there wakes a pass; so does a job's output handed over. A pass that
  moved something (a branch's head changed) is followed by the next at
  once. Nothing moving and nothing arriving: nothing is listed, but for
  a slow look, the net for an event missed (`idle`, 2 s). A folder that
  cannot be watched, and a `git` repository, whose inbox is a layer
  written by others, are looked at as before, every `every` (200 ms).
- **A pass that runs on is said**: one still running after a minute is
  reported once, on stderr and in the mrepo's folder,
  `runtime-stall.json`: the step it is at (`heads`, `back`, `post`, `intake`,
  `own`, `responses`, `request`, `execute`, `request again`, `checkpoint`,
  `heads again`,
  `waiting`, `failed`) and since when. Until it ends, no other pass is
  made: the inbox is not taken in.
- `stop({ repo, pid })`: a runtime ended, waited for until its process has
  ended: asked over its connection, then SIGTERM, then SIGKILL. Used by a
  parent's teardown and by the `haicc` app's.
- **A boot hook that fails stops the runtime**: nothing taken in, why
  written beside its repository (`<dir>/runtime.failed`, `FAILED`;
  `whyFailed({ repo })` reads it; gone at its next start), its status
  saying so while it lasts (`boot: { state, error }`), then stopped, its
  exit code 1.
- `booted({ repo })`: its boot hook waited for, as its status says it,
  until it is done (or it has none), or its runtime bailed out:
  `{ state: none | done | failed, error }`; the boot program waits on
  it.
- `commissioned({ repo })`: its commission waited for, as its status says
  it, until it is done or failed (its boot hook failed among it; the
  runtime gone with no reason left: `null`), bounded (`wait`, 30
  minutes); a parent's deploy waits on it.
  `decommission({ repo })`: its decommission asked and waited for; a
  parent's teardown runs it before `stop`.
- The runtime as a process, a request through it and back: its
  package's `start` test (`haiccing/base-package-runtime`), where its
  types are. Not here yet: the cycle on the p2p host and on native git,
  the commission and the decommission, a start detached: with the
  packages their protocols are in, as those are brought to the request.

## Tests

- `brittle-bare test/*.test.js` (Bare installed): the runtime from the command line (its version, a bad call); a package's program placed, started, stopped, its config laid; the types an mrepo holds, from its avro layer; a type requested of a registry stood in for, and through a real pass; the registry's answer read by its fixed reader; each test by its name in [test/](test/).
