import { useEffect, useState } from 'react'
import logo from '../assets/logo.svg'
import { type Filters, distLabel, filterChips, search, withDefaults } from '../data'
import { go } from '../router'
import { type Cv, actions, useStore } from '../store'
import { Btn, Chip, Icon } from '../ui'
import { AuthForm } from './ProfileBuilder'

export const DEMO_CV: Cv = {
  file: 'cv-sam-jansen.pdf',
  name: 'Sam Jansen',
  email: 'sam.jansen@example.nl',
  functie: 'Marketing medewerker',
  regio: 'Groningen',
  woonplaats: 'Groningen',
  huidigeBaan: 'Marketing medewerker bij Studio Noord',
  opleiding: 'HBO Communicatie',
  eerder: 'Stagiair communicatie bij Gemeente Haren',
  skills: ['Social media', 'Copywriting', 'Canva', 'SEO'],
  ervaring: ['Marketing medewerker · Studio Noord (2021–nu)', 'Stagiair communicatie · Gemeente Haren (2020)'],
}

type Suggestion = { id: string; name: string; prefs: Filters; reason: string; on: boolean }

/** Gesimuleerde "AI": stelt zoekprofielen voor op basis van woonplaats, huidige baan, opleiding en eerdere ervaring. */
const lc = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

function suggest(cv: Cv): Suggestion[] {
  return [
    { id: 's1', name: 'Marketing dichtbij', on: true, prefs: withDefaults({ functie: 'Marketing', regio: cv.woonplaats, afstand: 25 }),
      reason: `Je huidige baan (${lc(cv.huidigeBaan)}), binnen 25 km van waar je woont.` },
    { id: 's2', name: 'Communicatie in de regio', on: true, prefs: withDefaults({ functie: 'Communicatie', regio: cv.woonplaats, afstand: 50 }),
      reason: `Je opleiding (${cv.opleiding}) en eerdere ervaring (${lc(cv.eerder)}).` },
    { id: 's3', name: 'Social media & content', on: true, prefs: withDefaults({ functie: 'Social media', regio: cv.woonplaats, afstand: 50 }),
      reason: `Gebaseerd op je skills: ${cv.skills.slice(0, 3).join(', ').toLowerCase()}.` },
    { id: 's4', name: 'Een stap verder: marketing manager', on: false, prefs: withDefaults({ functie: 'Marketing manager', regio: cv.woonplaats, afstand: 100 }),
      reason: 'Een logische volgende stap na ruim 3 jaar ervaring. Mogelijk iets verder reizen.' },
    { id: 's5', name: 'Marketing in de Randstad', on: false, prefs: withDefaults({ functie: 'Marketing', regio: 'Utrecht', afstand: 50 }),
      reason: 'Veel marketingwerk in de Randstad. Handig als je overweegt te verhuizen of te pendelen.' },
  ]
}

const READ_STEPS = (cv: Cv) => [
  ['Woonplaats', cv.woonplaats],
  ['Huidige functie', cv.huidigeBaan],
  ['Opleiding', cv.opleiding],
  ['Eerdere ervaring', cv.eerder],
  ['Skills', cv.skills.join(', ')],
]

/** Korte onboarding die over de app heen verschijnt en altijd weggeklikt kan worden. */
export function Welcome() {
  const [step, setStep] = useState<'intro' | 'account' | 'lezen' | 'voorstel'>('intro')
  const loggedIn = useStore().profile.created
  const [shown, setShown] = useState(0)
  const [items, setItems] = useState<Suggestion[]>([])
  const cv = DEMO_CV

  const close = () => actions.dismissWelcome()
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && actions.dismissWelcome()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  // De "AI" leest het cv: gevonden gegevens verschijnen een voor een
  useEffect(() => {
    if (step !== 'lezen') return
    const steps = READ_STEPS(cv).length
    const t = setInterval(() => setShown((n) => n + 1), 650)
    const done = setTimeout(() => { setItems(suggest(cv)); setStep('voorstel') }, 650 * (steps + 1) + 500)
    return () => { clearInterval(t); clearTimeout(done) }
  }, [step, cv])

  const chosen = items.filter((i) => i.on)
  function save() {
    actions.saveSuggestedProfiles(chosen.map((i) => ({ name: i.name, prefs: i.prefs })), cv)
    go('/feed')
  }
  function skip() {
    close()
    go('/zoeken')
  }

  return (
    <div className="welcome-wrap" onClick={close}>
      <div className={`welcome${step === 'intro' ? ' navy' : ''}`} role="dialog" aria-modal="true" aria-label="Welkom bij Swipe4Work" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn welcome-x" aria-label="Sluiten, direct beginnen" onClick={close}><Icon n="x" /></button>

        {step === 'intro' && (
          <>
            <img className="welcome-logo" src={logo} alt="Swipe4Work" />
            <p className="kicker">Werk dat bij je past</p>
            <h2>Wij helpen je met <em>zoekprofielen</em></h2>
            <p className="lead">Upload je cv en onze slimme AI stelt zoekprofielen voor op basis van waar je woont, je huidige baan, je opleiding en wat je eerder deed. Jij kiest welke je bewaart.</p>
            <ul className="usp">
              <li><b>Zoekprofiel</b> Een opgeslagen zoekopdracht, met melding bij nieuwe vacatures</li>
              <li><b>Meerdere profielen</b> Voor een andere regio, een andere functie of voor iemand anders</li>
              <li><b>Veilig met een account</b> Voor de AI-functies heb je een gratis account nodig. Zoeken kan zonder</li>
            </ul>
            <Btn full kind="yellow" onClick={() => { setShown(0); setStep(loggedIn ? 'lezen' : 'account') }}>{loggedIn ? 'Upload mijn cv' : 'Account maken en cv uploaden'}</Btn>
            {!loggedIn && <button className="skip" onClick={() => setStep('account')}>Ik heb al een account</button>}
            <button className="skip" onClick={skip}>Overslaan, ik zoek zelf</button>
          </>
        )}

        {step === 'account' && (
          <>
            <h2>Eerst een gratis account</h2>
            <p className="lead muted">Zo houden we de AI-functies eerlijk en veilig, en blijven je zoekprofielen bewaard als je op een ander apparaat inlogt.</p>
            <AuthForm cta="Account maken en doorgaan" onDone={() => { setShown(0); setStep('lezen') }} />
            <button className="skip dark" onClick={skip}>Overslaan, ik zoek zelf</button>
          </>
        )}

        {step === 'lezen' && (
          <>
            <h2>We lezen je cv…</h2>
            <p className="lead muted">Even kijken wat we kunnen herkennen. (Demo: er wordt een voorbeeld-cv gebruikt.)</p>
            <div className="reading">
              <p className="kicker"><Icon n="file" size={14} /> {cv.file}</p>
              <ul>
                {READ_STEPS(cv).map(([k, v], i) => (
                  <li key={k} className={i < shown ? 'in' : ''}>
                    <i><Icon n="check" size={12} /></i>
                    <span><b>{k}</b>{v}</span>
                  </li>
                ))}
              </ul>
              <p className="muted small-note"><span className="spinner tiny" /> Zoekprofielen worden samengesteld…</p>
            </div>
            <button className="skip dark" onClick={skip}>Overslaan, ik zoek zelf</button>
          </>
        )}

        {step === 'voorstel' && (
          <>
            <h2>Dit stellen we voor</h2>
            <p className="lead muted">Vink aan welke zoekprofielen je wilt bewaren. Je kunt ze later altijd aanpassen.</p>
            <ul className="suggest">
              {items.map((it) => {
                const count = search(it.prefs).length
                return (
                  <li key={it.id}>
                    <label className={`sg${it.on ? ' on' : ''}`}>
                      <input type="checkbox" checked={it.on} onChange={() => setItems(items.map((x) => (x.id === it.id ? { ...x, on: !x.on } : x)))} />
                      <i className="box"><Icon n="check" size={14} /></i>
                      <span className="sg-main">
                        <b>{it.name}</b>
                        <small className="why"><Icon n="spark" size={12} /> {it.reason}</small>
                        <span className="chips small">
                          {filterChips(it.prefs).map((c) => <Chip key={c.key}>{c.key === 'regio' ? `${it.prefs.regio} · ${distLabel(it.prefs.afstand)}` : c.label}</Chip>)}
                          <Chip>{count} vacatures</Chip>
                        </span>
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
            <Btn full kind="yellow" disabled={chosen.length === 0} onClick={save}>{chosen.length === 0 ? 'Kies minstens één zoekprofiel' : `Bewaar ${chosen.length} ${chosen.length === 1 ? 'zoekprofiel' : 'zoekprofielen'}`}</Btn>
            <button className="skip dark" onClick={skip}>Overslaan, ik zoek zelf</button>
          </>
        )}
      </div>
    </div>
  )
}
