import { useState } from 'react'
import { sectorOf, vacancyById } from '../data'
import { type Route, go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, SwipeToConfirm, TopBar, VacancyArt } from '../ui'
import { AccountModal, ProfileBuilder } from './ProfileBuilder'

export function Apply({ route }: { route: Route }) {
  const st = useStore()
  const v = vacancyById(route.segs[1])
  const [sent, setSent] = useState<string | null>(null)
  const [profileDone, setProfileDone] = useState(false)
  const [login, setLogin] = useState(false)
  if (!v) return null
  const needsProfile = !st.profile.created && !sent
  const step = sent ? 'sent' : needsProfile && !profileDone ? 'profile' : 'confirm'

  function submit() {
    setSent(actions.apply(v!.id))
  }

  return (
    <>
      <TopBar title={step === 'sent' ? 'Verstuurd' : 'Solliciteren'} back={step === 'sent' ? false : '/vacature/' + v.id} />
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
            <h3>Wat gebeurt er hierna?</h3>
            <ol className="steps">
              <li><b>Wij vragen je door.</b> Je krijgt een bericht met een paar korte vragen over {sectorOf(v).short.toLowerCase()} en jouw situatie.</li>
              <li><b>Je vult je skills aan.</b> We laten zien welke skills {v.company} zoekt en welke je nog mist.</li>
              <li><b>De werkgever krijgt een complete sollicitatie.</b> Zij hoeven niets meer na te vragen en reageren daardoor sneller.</li>
            </ol>
            <div className="confirm-slot"><SwipeToConfirm label="Swipe om te versturen" onDone={submit} /></div>
          </>
        )}

        {step === 'sent' && (
          <div className="sent">
            <span className="sent-emoji">🎉</span>
            <h2>Je sollicitatie is onderweg!</h2>
            <p className="lead-sm">Binnen een paar seconden krijg je een eerste bericht van ons met een paar vragen. Beantwoord ze nu, dan ligt je sollicitatie complet bij {v.company}.</p>
            <Btn full kind="yellow" onClick={() => go('/berichten/' + sent, true)}>Naar mijn berichten</Btn>
            <Btn full kind="ghost" arrow={false} onClick={() => go('/feed', true)}>Verder swipen</Btn>
          </div>
        )}
      </div>
    </>
  )
}
