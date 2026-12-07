# base-package-splectral

SPLectral, an app platform beside the host: the install shown in a browser, its components served.

SPLectral is for seeing and working with a running system. Deployed by
the boot mrepo beside the host, it runs a server once it is started, the
data layer. The server follows the boot mrepo's outbox folder and serves
its page: the install as a tree, and its commands. Its components are
apps, each served at `/<position>/` (below, "Components").

## Decided

Brought onto today's runtime with two parts redesigned, the rest as it
was (the human, 2026-12-03: "Should we redesign now, or after
upgrade?"; "New design sounds good"):

- **Its own page asks, it does not fold**: the install shown as the
  mrepos answer for it (`haicc/mrepos`, each one's service state), a
  command a view, as the terminal would; not folded from the command
  records in the boot mrepo's outbox (what ended without a command was
  not seen).
- **Two planes, separate concerns** (the human: "The two planes are
  separate concerns"): `haicc`, the management plane, every mrepo's,
  always open; a component's SPLectral plane, its external traffic
  (its pages), its own inbox and outbox over the one processing core,
  its requests in the request log as every request.
- **The package defines the other plane** (the human: "The package
  defines the other plane"): a plane is declared by a package, as a
  layer is; the runtime knows planes in general; an mrepo has the
  planes its packages define.
- **Tied to the service protocol** (the human: "Would you tie it in
  with the service protocol?"): the SPLectral plane is the component's
  external API, behind the service's door: opened by `service/start`
  (its `start` hook), closed by `service/stop`; a request on it in
  another state answered `not now`.
- **A component, one package deployed**: an ordinary package, deployed
  by `boot/deploy` from its list (the runtime ring, `service`, its
  own), its package bringing its plane and its hooks; no second half,
  nothing laid outside a list (`splectral/install` goes). SPLectral
  adds only its own: the server, the site, a browser request routed
  into a component's plane.
- **As it was**: the site and its tabs, the URI chopped, a page a
  command's answer like for like with the command line, the help
  viewer a standalone first implementation.

- **In four stages** (the human, 2026-12-03: "agreed, go ahead"), each
  a step of its own with its reviews:
  1. **The platform**: SPLectral's mrepo on today's forms, its server,
     its site, its own page the install's tree, asked through the boot
     mrepo as the terminal asks (`haicc/mrepos`, each mrepo's service
     state); no plane, no runtime change.
  2. **Planes in the runtime**: a package declares a plane (its
     `<plane>/inbox`, `<plane>/outbox`, laid as any layer); the
     runtime's intake reads every plane's inbox, a request answered to
     its plane's outbox (`base-docs-vision`, "Request realms": one
     processing core, no loop of a platform's own); the service's door:
     a request on a plane beside `haicc` answered `not now` unless the
     service is started.
  3. **The help viewer**, an ordinary package on its plane, reading the
     info at `docs`.
  4. **The log viewer**, any mrepo's request log, the dev tooling's
     too.
- **Stage 1's own** (the human, 2026-12-03: "agreed, go ahead"; after
  its opening review, "I agree"):
  - **The words, read as they are written** (the typed list first
    decided, reversed on the opening review: a reader that is no mrepo
    holds no type but AVRO's own, the terminal would print it, a fact
    said twice, `haicc/mrepos` needing the registry): the server reads
    `haicc/mrepos`'s words, exact as the how-to runner reads them; each
    mrepo's service state added to them; a typed reader for a program
    that is no mrepo, one helper beside the terminal's, its schemas from
    the registry, a step of its own later.
  - **The server a runtime program**: started by `runtime/start` as
    any program, its own launcher (a copy of the runtime's) gone, the
    contract a program keeps (its state, its end with the runtime) its
    own; its port 4400, a free one when that one is taken, its URL in
    its state and `splectral/status`'s answer (a settings record first
    decided, reversed on the opening review: nothing changes the port in
    stage 1; a platform's config is its plane's, stage 2).
  - **It asks as the terminal does**: at the boot mrepo, the install's
    root, its `from` its own unique URI (`local/splectral`), its reply
    `/haicc/terminal`.
  - **No commands list on its own page**: it was the boot outbox
    folded; a command's history is a request log, the log viewer's
    (stage 4), any mrepo's, the boot's too. Its own page: the
    install's tree.
  - **`mycelium-value-avro` out of it**: typed data through today's
    types and attachments, from the schema registry; the module retires
    with it.
  - **What nothing uses, removed**: `splectral-server`'s `cli.js`,
    `schemas/`, its paths `/records`, `/record/<key>`, `/structure`,
    `/stream`; the side queues (`mrepo-base-request`'s `queueOf`,
    `keyed`) and with them `mycelium-container-document` (their last
    active user); `runtime/lay` (its one user `splectral/install`:
    nothing laid outside a list); `mycelium-value-avro` (its last active
    user gone); the repositories' archiving asked of the human.
  - **After its re-review** (the human, 2026-12-03: "Yes, apply"): the
    service state in `haicc/mrepos`'s lines the recorded one (its
    topic's latest, not a live one), filtered as the other fields
    (`[service='started']`); the server's `from` its identity's URI,
    its `to` the boot mrepo's identity, the request made with `asked`,
    its answer waited for 10 s, then an error page; every page view a
    request in the boot mrepo's log (accepted, a known issue when
    built); `boot` and `haicc` activated at `boot` (management, the
    always-open plane), the server alone behind the door;
    `splectral/status` in words (`The server runs at
    http://127.0.0.1:4400, pid <pid>.`, `The server does not run.`); a
    test waiting, bounded, for the server's end after a teardown.
- **Designed and approved, parked** (the human, 2026-12-03: "Please park
  the implementation on this once the design is done and approved";
  "Yes, apply, merge"): stage 1 built after the dev tooling; what is
  below, and the pages it names, as they were until then.
  - **Tested**: `splectral.sh` rewritten (its workbench half out, its
    expects in words); the how-to `program` on SPLectral itself
    (`service/stop`, `service/start`, `splectral/status`: the door end
    to end; `watch` folded into it); the how-to `platform` deploying a
    plain service mrepo through SPLectral and tearing it down (`boot`
    and `haicc` in its list for it); a `deployed` test, as crud's: the
    door, an mrepo not running, not reached or with no service;
    `splectral-server`'s tests: the boot mrepo not answering, the port
    taken.

What is below is as it was before the schema migration, rewritten as
each stage is built.

## Links

- [start](modules/pear-full-square/splectral-server/external/start/)
- [stop](modules/pear-full-square/splectral-server/external/stop/)
- [status](modules/pear-full-square/splectral-server/external/status/)
- [install](modules/pear-full-square/splectral-server/external/install/)
- [howto](howto/)
- [mrepo](mrepo/)
- [test](test/)
- [test-reports](test-reports/)
- [modules](modules/)

## Included packages

- [base-package-runtime](../base-package-runtime/)
- [base-package-info](../base-package-info/)
- [base-package-help](../base-package-help/)
- [base-package-protocol](../base-package-protocol/)
- [base-package-boot](../base-package-boot/)
- [base-package-service](../base-package-service/)
- [base-package-haicc](../base-package-haicc/)

## What it shows

The site: a tab for SPLectral's own page (`install`, at `/` and
`/install`), then a tab for each component installed; past five, the
rest in a drop-down. The URI is chopped: the site serves `/`, a
component its first name and the rest, its page in the site's content
area (`/help/hdlc/validation`: the help viewer's page
`hdlc/validation`). A static page, the server's for now (the team,
2026-11-19: "Start simple").

Its own page, `install`, shows the install: the mrepos as a tree, each with its service state; a
swarm's peers under their swarm, a swarm's peer as one node with its
container's state. It is what the commands made: folded from their
records, not asked of the mrepos, so a runtime or a container that
ended without a command is not seen.

The commands: a line each, with when it completed, the mrepos it was
sent on to, its result and how long it took; a line opened shows its
record whole, its log in it.

Every command that comes in through the boot mrepo: what a terminal
sends, on this machine. A command the mrepos send among themselves (a
hook) is in the log of the command that caused it, not a line of its
own.

## Components

A component is an app: an mrepo SPLectral deploys, in two halves.

```
haicc splectral boot/deploy help haiccing/base-package-service
haicc splectral splectral/install help splectral/base-component-help-viewer
haicc splectral/help service/initialise
haicc splectral/help service/start
```

The first half is haicc's: a plain service-managed mrepo. The second is
SPLectral's: the component's packages, all of its own organisation,
placed in that mrepo's folder (`splectral/`), its SPLectral inbox and
outbox beside them, its `start` and `stop` hooks laid by the mrepo
itself; its service started, its program runs. The browser asks
`/help/<path>`: the server writes the page request into the
component's SPLectral inbox and answers with the page that comes back
in its outbox; what the component asks for meanwhile (`info/get` at
`docs`, say) the server runs as a terminal does. Commands for the
component as an mrepo go through haicc, as to any: `haicc
splectral/help service/stop`, `haicc splectral boot/teardown help`.

## Config

The `splectral` protocol's, in `protocol.js`: `start`, `stop` and
`status` at the mrepo itself, `.`; `install` at a position below `main`.

| action | arguments | |
|---|---|---|
| `start` | the port, optional: 4400; `0` any free one | running already: left as it is |
| `stop` | none | the server ended |
| `status` | none | whether it runs, its URL, the folder it follows |
| `install` | the component, `<org>/<package>`; at the position of an mrepo it deployed | its packages laid on top: the second half of a dual install |

The service's `start` and `stop` do the first two by their hooks; the
actions are for a server on another port, or started again.

## Package

- `protocol.js`: the `splectral` protocol, its config and its actions,
  from `splectral-server`.
- `run.js`: the server's program, what `splectral/start` starts from the
  mrepo's own packages.
- `main.js`: the dispatcher, the bundle's main, generated.
