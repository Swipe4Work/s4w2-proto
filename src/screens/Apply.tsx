import { useEffect, useState } from 'react'
import { vacancyById } from '../data'
import { type Route, go } from '../router'
import { actions, useStore } from '../store'
import { TopBar, VacancyArt } from '../ui'
import { AccountModal, ProfileBuilder } from './ProfileBuilder'

export function Apply({ route }: { route: Route }) {
  const st = useStore()
  const v = vacancyById(route.segs[1])
  const [profileDone, setProfileDone] = useState(false)
  const [login, setLogin] = useState(false)
  const ready = !!v && (st.profile.created || profileDone)
  useEffect(() => {
    if (ready) go('/berichten/' + actions.apply(v!.id), true)
  }, [ready, v])
  if (!v) return null

  return (
    <>
      <TopBar title="Solliciteren" back={'/vacature/' + v.id} />
      <div className="pad">
        <div className="apply-for">
          <VacancyArt v={v} />
          <div>
            <p className="kicker">{v.company}</p>
            <b>{v.title}</b>
          </div>
        </div>

        {!ready && (
          <>
            <h2>Maak een account om te solliciteren</h2>
            <p className="lead-sm">Tot nu toe hoefde je niets in te vullen. Omdat een werkgever je gaat beoordelen, hebben we nu een account nodig. Geen motivatiebrief, geen uitgebreid formulier.</p>
            <p className="muted small-note">Heb je al een account? <button className="link" onClick={() => setLogin(true)}>Inloggen</button></p>
            <ProfileBuilder cta="Account maken en verder" onDone={() => setProfileDone(true)} />
            <AccountModal open={login} start="login" onClose={() => setLogin(false)} onDone={() => setProfileDone(true)} title="Inloggen" />
          </>
        )}
      </div>
    </>
  )
}
