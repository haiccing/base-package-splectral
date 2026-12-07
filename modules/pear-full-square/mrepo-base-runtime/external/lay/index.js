// lay: runtime/lay . <path>, the runtime config of a package placed in the
// mrepo's folder laid into its runtime layer (README.md beside it).
import { existsSync, readFileSync } from 'bare-fs'
import Bundle from 'bare-bundle'
import { tick } from 'mycelium-topic-folder'
import { isRuntimeConfig, laying } from 'mrepo-base-request'
import { programAt } from '../../internal/program/index.js'

// What a package brings to the runtime layer, by the one rule a setup is
// laid by (mrepo-base-request, laid): its runtime config, the runtime
// layer's part (no avro: closed to requests), not the layer's own
// definition, not its pages.
const config = key => key.startsWith('/mrepo/runtime/') && isRuntimeConfig(key.slice('/mrepo/'.length))

// log: none (which records it laid is what the request changed, said once: its processing's)
export async function lay (exec, { args: [path] = [] }) {
  const dir = exec.runtime.dir
  if (!dir) throw new Error('no directory in the context')
  const p = programAt(dir, path)
  if (!existsSync(p.bundle)) throw new Error(`no package there: ${p.path} (its bundle, ${p.path}.bundle, in the mrepo's folder)`)
  const bundle = Bundle.from(readFileSync(p.bundle))
  const keys = Object.keys(bundle.files).filter(config).sort()
  if (!keys.length) throw new Error(`nothing to lay: ${p.path} brings no runtime config (mrepo/runtime/)`)
  // as they cross in: the hook files one record (the hooks document
  // replaced), a laid record stamped, by the runtime's clock
  const laid = laying(keys.map(k => [k.slice('/mrepo/'.length), bundle.read(k)]), () => tick())
  for (const [at, bytes] of laid) exec.put(`/${at}`, bytes)
  return `Laid the runtime config of ${p.path} into the runtime layer: ${keys.length} ${keys.length === 1 ? 'file' : 'files'}.`
}
