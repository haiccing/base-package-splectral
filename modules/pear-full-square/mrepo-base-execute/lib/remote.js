// A command sent on: a request whose position is a shortcut is not executed
// here. The command that follows is sent to the mrepo linked there, as it
// is, a subrequest of this one, and its answer becomes this request's
// result.
//   pass(ctx, name, request, to, command, flags)
//     to        where it leads (mrepo-base-xpath's resolve): { at, mrepo,
//               folder, dir }: the linked mrepo's unique URI and its folder
//     command   the command sent on, its words
//     flags     the flags in force here: those that hold down a chain go
//               with it, written into its line
//     the child request asked: its line the command; from this mrepo, for
//     the linked one; its parent this request ({ mrepo, number }: this
//     mrepo's unique URI, this request's number); its answer to the linked
//     mrepo's own outbox (/<linked mrepo>/haicc/outbox), where it is picked
//     up for this request and pushed on this mrepo's inbox (the runtime);
//     dropped into the linked mrepo's inbox folder (<dir>/haicc/inbox; the
//     same peer: direct; another peer needs dispatch)
//     -> where it was sent, the parent's sent: { at, mrepo, folder,
//        offset }: the child's offset at the linked mrepo, its confirmation,
//        its answer found by it in that mrepo's outbox
import { asked, drop, hasInbox, carrying, lineOf } from 'mrepo-base-request'

export function pass (ctx, name, request, to, command, flags = {}) {
  if (!to?.dir || !hasInbox(to.dir)) throw new Error(`not reachable: ${to?.at} (no inbox at ${to?.dir})`)
  const here = ctx.uri ?? ctx.name
  const child = asked(lineOf(carrying(command, flags, ctx.protocols ?? {})), { from: here, to: to.mrepo, reply: `/${to.mrepo}/haicc/outbox`, parent: { mrepo: here, number: request.number } })
  // dropped as everyone drops a request: its offset the linked mrepo's
  const offset = drop(to.dir, child)
  return { at: to.at, mrepo: to.mrepo, folder: to.folder, offset }
}
