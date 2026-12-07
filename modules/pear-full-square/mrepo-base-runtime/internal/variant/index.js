// variant: the variant at a position, written into the mrepo's avro layer
// by the runtime, an internal handler (README.md beside it).
import { AUTHOR } from 'mrepo-base-request'
import { oneAtATime } from '../request-type/index.js'

// Where an mrepo registers what is at a position: avro/variants/<position>.json.
export const VARIANTS = '/avro/variants'

// variant(ctx, position, type) -> the variant written ({ type }), or null
// when removed (type null; none there: nothing done)
export async function variant (ctx, position, type) {
  if (typeof position !== 'string' || !position || position.split('/').some(p => !p || p === '.' || p === '..')) throw new Error(`not a position: ${position}`)
  const at = `/variants/${position}.json`
  return oneAtATime(async () => {
    const c = await ctx.writer.change('avro')
    if (type) await c.put(at, Buffer.from(JSON.stringify({ type }, null, 2) + '\n'))
    else if (await ctx.repo.find(`/avro${at}`) !== null) c.remove(at)
    else return null
    await c.commit(type ? `The variant at ${position}: ${type}` : `The variant at ${position} removed`, { author: AUTHOR })
    return type ? { type } : null
  })
}
