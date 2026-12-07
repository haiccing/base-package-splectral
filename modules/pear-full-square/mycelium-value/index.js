// mycelium-value: the simple value transformations: one value to bytes and
// back, by a handler (README.md beside it). A handler is what a storage
// container is given: { extension, encode(value) -> bytes, decode(bytes) ->
// value }.
//   json         one line of JSON
//   avro(type)   AVRO's binary of a value by the type given (mycelium-avro's):
//                plain, the value's bytes and nothing else: for within an
//                install, where a type's URI names one schema
export const json = {
  extension: 'json',
  encode: value => Buffer.from(JSON.stringify(value) + '\n'),
  decode: bytes => JSON.parse(Buffer.from(bytes).toString('utf8'))
}

// A value as plain data (the library reads a record as an object of its own
// class): records and maps plain objects, arrays arrays, bytes kept.
const plain = v => (Array.isArray(v) ? v.map(plain) : v instanceof Uint8Array ? v : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v)

// avro(type) -> a handler for values of that type. encode: the value's
// bytes, as the library writes them, nothing checked first (we fail on an
// inability to function, never on a check inside: a value that cannot be
// written fails as the library fails; a field its type does not name is
// not written); decode: the bytes read whole as that type.
export function avro (type) {
  return {
    extension: 'avro',
    encode (value) {
      return Buffer.from(type.toBuffer(value))
    },
    decode (bytes) {
      // catch: bytes that are no value of the type: said as that
      try { return plain(type.fromBuffer(Buffer.from(bytes))) } catch (err) { throw new Error(`not the bytes of a value of its type: ${err.message}`, { cause: err }) }
    }
  }
}
