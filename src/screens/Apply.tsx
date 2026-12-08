import { useState } from 'react'
import { sectorOf, vacancyById } from '../data'
import { type Route, go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, TopBar, VacancyArt } from '../ui'
import { AccountModal, ProfileBuilder } from './ProfileBuilder'

export function Apply({ route }: { route: Route }) {
  const st = useStore()
  const v = vacancyById(route.segs[1])
  const [profileDone, setProfileDone] = useState(false)
  const [login, setLogin] = useState(false)
  if (!v) return null
  const step = !st.profile.created && !profileDone ? 'profile' : 'confirm'

  function submit() {
    go('/berichten/' + actions.apply(v!.id), true)
  }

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

        {step === 'profile' && (
          <>
            <h2>Maak een account om te solliciteren</h2>
            <p className="lead-sm">Tot nu toe hoefde je niets in te vullen. Omdat een werkgever je gaat beoordelen, hebben we nu een account nodig. Geen motivatiebrief, geen uitgebreid formulier.</p>
            <p className="muted small-note">Heb je al een account? <button className="link" onClick={() => setLogin(true)}>Inloggen</button></p>
            <ProfileBuilder cta="Account maken en verder" onDone={() => setProfileDone(true)} />
            <AccountModal open={login} start="login" onClose={() => setLogin(false)} onDone={() => setProfileDone(true)} title="Inloggen" />
          </>
        )}

        {step === 'confirm' && (
          <>
            <h2>Klaar om te solliciteren?</h2>
            <div className="card who">
              <p className="kicker"><Icon n="eye" size={14} /> Dit ziet {v.company} van jou</p>
              <p><b>{st.profile.name}</b> · {st.profile.skills.slice(0, 4).join(', ') || 'geen skills'}{st.profile.skills.length > 4 ? ` +${st.profile.skills.length - 4}` : ''}</p>
              <p className="muted small-note">Pas als je compleet bent, wordt je sollicitatie aan de werkgever getoond.</p>
            </div>
            <div className="banner warn"><Icon n="lock" size={16} /><span><b>Je sollicitatie is pas verstuurd als je de vragen hebt beantwoord.</b> Swipen start de sollicitatie, het beantwoorden maakt hem af.</span></div>
            <h3>Wat gebeurt er hierna?</h3>
            <ol className="steps">
              <li><b>Je beantwoordt een paar vragen.</b> Je krijgt een bericht met een paar korte vragen over {sectorOf(v).short.toLowerCase()} en jouw situatie.</li>
              <li><b>Je vult je skills aan.</b> We laten zien welke skills {v.company} zoekt en welke je nog mist.</li>
              <li><b>Dan pas wordt je sollicitatie verstuurd.</b> De werkgever krijgt een complete sollicitatie, hoeft niets na te vragen en reageert daardoor sneller.</li>
            </ol>
            <Btn full kind="yellow" onClick={submit}>Solliciteer</Btn>
          </>
        )}

      </div>
    </>
  )
}
