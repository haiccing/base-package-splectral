# mycelium-container-document

A storage container: a folder of documents, a file each.

Each document is written under a temporary name, then renamed, in the
encoding it is given (a handler such as `mycelium-value-json`). Writers may
work in parallel, each with its own names. A topic's records, a record a
file under its offset, are `mycelium-topic-folder`'s.

## Links

- [test](test/)

## Usage

```js
import { documents } from 'mycelium-container-document'
import * as json from 'mycelium-value-json'
const box = documents('/some/folder', json)
const name = box.add({ a: 1 })   // a new, time-ordered name
box.write('config', { b: 2 })    // a name of the caller's
box.list()                       // names, in order
box.read(name); box.remove(name)
```

## Tests

- `brittle-bare test/*.test.js` (Bare installed): documents written, listed in order, read, removed; each test by its name in [test/](test/).
