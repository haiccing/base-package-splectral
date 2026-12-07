# lay

Lays the runtime config of a package placed in the mrepo's folder into its runtime layer: its hooks, its laid records.

The second half of a deploy, for a platform: an mrepo deployed as any
other (the first half), a platform places a package of its own in the
mrepo's folder, and the mrepo lays that package's runtime config on top
of its own, itself: its runtime is the one writer of its layers.
SPLectral's components are made so (`splectral/install`).

## Signature

`lay(exec, { args })`: requested as `runtime/lay . <path>`.

## Arguments

1. The package, by its path in the mrepo's folder, `.bundle` left out:
   `splectral/packages/splectral/base-component-help-viewer`. Required.

## Returns

What it did, said: `Laid the runtime config of <path> into the runtime
layer: <n> files.` Which files: what the request changed, in its
processing (`changed`, the runtime layer's paths added).

## Errors

- No path: `missing argument: package`.
- A path that leaves the folder, or is absolute: `not a package in the
  mrepo's folder`.
- No bundle there: `no package there`.
- The package brings no runtime config: `nothing to lay`.

## Design

- **What is laid, by the one rule** (`mrepo-base-request`, `laying`, the
  deploy's `lay` the same): the package's runtime config in the runtime
  layer (`mrepo/runtime/`, but the layer's own definition and its
  pages); nothing of the `avro` layer, closed to requests. Its hook
  files one record of the hooks topic (`/runtime/hooks`): the hooks
  document replaced by the package's, a new record; a laid record (its
  offset null) stamped with its offset by the runtime's clock and
  written under it in its topic's folder.
- **Not an upgrade in place**: it is the second half of a deploy. A
  change is a teardown, then both halves again.
- The package is read from its bundle where the platform placed it; the
  mrepo reads no other file of the machine.
