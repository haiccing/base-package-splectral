// A job waited for: an action parks its request until an outside job ends
// (exec.wait), the runtime free meanwhile to execute other requests, such
// as the commands the job itself sends in. The job's request is a
// subrequest of the one parked: as its promise ends, what it returns is a
// request returned, handed to the runtime (ctx.respond), which queues it
// in pending under the offset reserved here, its parent's continuation
// (parent: this mrepo, this request's number). The action is then executed
// again with it, exec.resumed: { status, message, attachments }.
//   park(ctx, name, request, job)
//     job       an async function, run outside the execution: -> what it
//               says happened, as an action says it (a text, or { message,
//               attachments }, its values written as wrappers); what it
//               throws, or attaches what cannot be written: failed, its message
//     -> how the request waits: { resume: true }
import { filled, returned, wrapped, needed, offsetOf } from 'mrepo-base-request'

export function park (ctx, name, request, job) {
  if (!ctx.respond) throw new Error('no runtime to hand a job\'s output to (ctx.respond)')
  const offset = offsetOf(ctx)
  const here = ctx.uri ?? ctx.name
  // the job's own request: the same command, for this request's branch
  const child = { ...filled(request.form, { from: here, to: here, reply: `/${here}/execute/${name}`, parent: { mrepo: here, number: request.number } }), command: request.command }
  const say = v => (typeof v === 'string' ? { message: v, attachments: [] } : { message: v?.message, attachments: v?.attachments ?? [] })
  // what it returns, or what failed, handed to the runtime when it ends:
  // queued under its parent, under the offset reserved here (its key)
  Promise.resolve()
    .then(job)
    // its values' types not held requested first, where it writes them
    // (the runtime's ctx.requestTypes, one request for types at a time)
    .then(async v => { const { message, attachments } = say(v); await ctx.requestTypes?.(needed(ctx.types ?? null, attachments)); return returned(child, 'done', message, wrapped(ctx.types ?? null, attachments)) })
    .catch(err => returned(child, 'failed', err.cause ? `${err.message}\ncaused by: ${err.cause.message ?? err.cause}` : err.message))
    .then(r => ctx.respond(r, String(offset)))
  return { resume: true }
}
