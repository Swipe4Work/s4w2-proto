import { useSyncExternalStore } from 'react'
import { go } from './router'
import { actions, getState } from './store'
import { AccountModal } from './screens/ProfileBuilder'
import { toast } from './ui'

type Req = { title: string; intro?: string; then?: () => void } | null
let req: Req = null
const listeners = new Set<() => void>()
const setReq = (r: Req) => {
  req = r
  listeners.forEach((l) => l())
}
const useReq = () => useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), () => req)

/** Voert `then` uit zodra je een account hebt; zonder account eerst een popup om er snel een te maken. */
export function requireAccount(opts: { title: string; intro?: string }, then: () => void) {
  if (getState().profile.created) then()
  else setReq({ ...opts, then })
}

/** Solliciteren: met account direct door naar je sollicitatie, zonder account eerst de popup. */
export function startApply(vid: string) {
  requireAccount(
    { title: 'Maak een account om te kunnen solliciteren', intro: 'Dat gaat snel: met Google, LinkedIn of alleen je e-mailadres of telefoonnummer. Daarna staat je sollicitatie meteen klaar.' },
    () => go('/sollicitaties/' + actions.apply(vid)),
  )
}

export function AuthHost() {
  const r = useReq()
  return (
    <AccountModal
      open={!!r}
      start="register"
      title={r?.title ?? ''}
      intro={r?.intro}
      onClose={() => setReq(null)}
      onDone={() => { const t = r?.then; setReq(null); toast('Welkom bij Swipe4Work'); t?.() }}
    />
  )
}
