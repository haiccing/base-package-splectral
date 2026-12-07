# lib/

The parts of mrepo-base-execute, a file each, imported by its `index.js`.

| file | |
|---|---|
| `changes.js` | What one commit changed against another: the paths added, changed and removed between their trees, files only, in path order. |
| `remote.js` | A command sent on: a subrequest dropped into the inbox of the mrepo a shortcut leads to, its line the command, the flags in force written into it, its parent this request, its answer to that mrepo's own outbox; where it went, the parent's `sent`. |
| `wait.js` | A job waited for: the request parked, waiting `{ resume: true }`; what the job says a request returned, its parent the parked request, handed to the runtime as the job's promise ends (`ctx.respond`) and queued under the parent, under the offset reserved. |
