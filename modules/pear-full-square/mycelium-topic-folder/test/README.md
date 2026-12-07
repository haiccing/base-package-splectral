# test/

The tests of mycelium-topic-folder, a section per file, each test by its name.

## `record.test.js`

- a record: a data container, its value's type in its headers; stamped with its offset as it arrives
- the writing process's clock: now, or the last plus one; the next of a topic by it, any number of records between commits
- latest: the highest offset, parsed; none: null; a hidden file not a record
- update: a document topic changed by an array of changes, the latest read, a key set, a value null deleted; the new record returned

## `stream.test.js`

- stream: a record's name is its offset, the time it arrived, in milliseconds
- stream: offsets only grow, never two the same: an offset taken, the next one
- stream: kept in buckets, two levels, each folder a prefix of the offset
- stream: listed in the natural order, the newest first; after, before, limit
- stream: senders in parallel, each its own process: every record its own offset, none lost
