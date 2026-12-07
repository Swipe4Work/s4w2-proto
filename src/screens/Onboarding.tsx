import { useEffect, useState } from 'react'
import logo from '../assets/logo.svg'
import { CITY_NAMES, DISTANCES, FUNCTIES, autoName, distLabel, emptyFilters } from '../data'
import { type Cv, actions } from '../store'
import { Btn, Chip, Icon } from '../ui'

export const DEMO_CV: Cv = {
  file: 'cv-sam-jansen.pdf',
  name: 'Sam Jansen',
  email: 'sam.jansen@example.nl',
  functie: 'Marketeer',
  regio: 'Groningen',
  skills: ['Social media', 'Copywriting', 'Canva', 'SEO'],
  ervaring: ['Marketing medewerker · Studio Noord (2021–nu)', 'Stagiair communicatie · Gemeente Haren (2020)'],
}

/** Korte onboarding die over de app heen verschijnt en altijd weggeklikt kan worden. */
export function Welcome() {
  const [step, setStep] = useState<'intro' | 'cv' | 'vragen'>('intro')
  const [reading, setReading] = useState(false)
  const [cv, setCv] = useState<Cv | null>(null)
  const [functie, setFunctie] = useState('')
  const [regio, setRegio] = useState('Groningen')
  const [afstand, setAfstand] = useState(50)
  const [naam, setNaam] = useState('')

  const close = () => actions.dismissWelcome()
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && actions.dismissWelcome()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  function upload() {
    setReading(true)
    setTimeout(() => {
      setReading(false)
      setCv(DEMO_CV)
      setFunctie(DEMO_CV.functie)
      setRegio(DEMO_CV.regio)
    }, 1400)
  }
  function finish() {
    actions.completeOnboarding({ functie: functie.trim(), regio, afstand }, cv, naam)
  }

  return (
    <div className="welcome-wrap" onClick={close}>
      <div className={`welcome${step === 'intro' ? ' navy' : ''}`} role="dialog" aria-modal="true" aria-label="Welkom bij Swipe4Work" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn welcome-x" aria-label="Sluiten, direct beginnen" onClick={close}><Icon n="x" /></button>
        {step !== 'intro' && (
          <button className="icon-btn welcome-back" aria-label="Terug" onClick={() => setStep(step === 'vragen' ? 'cv' : 'intro')}><Icon n="back" /></button>
        )}

        {step === 'intro' && (
          <>
            <img className="welcome-logo" src={logo} alt="Swipe4Work" />
            <p className="kicker">Swipe. Match. Work.</p>
            <h2>Vind werk dat <em>écht</em> bij je past</h2>
            <p className="lead">Je ziet alle vacatures al. Wil je ze op jou laten aansluiten? Dat kost een minuut en hoeft niet: geen account, geen cv, geen motivatiebrief.</p>
            <ul className="usp">
              <li><b>Leuk</b> Scroll door de feed en bewaar wat je aanspreekt</li>
              <li><b>Eerlijk</b> Werkgevers zien pas wie je bent als jij solliciteert</li>
              <li><b>Snel</b> Solliciteren in een paar tikken</li>
            </ul>
            <Btn full kind="yellow" onClick={() => setStep('cv')}>Stel mijn zoekprofiel in</Btn>
            <button className="skip" onClick={close}>Overslaan, ik begin direct</button>
          </>
        )}

        {step === 'cv' && (
          <>
            <h2>Zal ik een voorzet doen?</h2>
            <p className="lead">Upload je cv en wij stellen een zoekprofiel voor. Helemaal optioneel.</p>
            {!cv && !reading && (
              <button className="drop" onClick={upload}>
                <Icon n="file" size={28} />
                <b>Upload je cv</b>
                <span>PDF of Word · demo: er wordt een voorbeeld-cv gelezen</span>
              </button>
            )}
            {reading && (
              <div className="drop busy">
                <span className="spinner" />
                <b>We lezen je cv…</b>
                <span>Functie, regio en skills worden herkend</span>
              </div>
            )}
            {cv && (
              <div className="card cv-result">
                <p className="kicker"><Icon n="spark" size={14} /> Uit je cv gehaald</p>
                <h3>{cv.file}</h3>
                <p className="muted">Klopt dit niet? Pas het op de volgende stap aan.</p>
                <div className="chips">
                  <Chip>{cv.functie}</Chip>
                  <Chip>{cv.regio}</Chip>
                  {cv.skills.map((s) => <Chip key={s}>{s}</Chip>)}
                </div>
              </div>
            )}
            {cv ? (
              <Btn full kind="yellow" onClick={() => setStep('vragen')}>Ziet er goed uit</Btn>
            ) : (
              <Btn full kind="ghost" arrow={false} onClick={() => setStep('vragen')}>Liever geen cv, ik beantwoord 2 vragen</Btn>
            )}
            <button className="skip dark" onClick={close}>Overslaan, ik begin direct</button>
          </>
        )}

        {step === 'vragen' && (
          <>
            <h2>Twee vragen, en je zoekprofiel staat</h2>
            <label className="field">
              <span>Welke functie zoek je? <em>(optioneel)</em></span>
              <input value={functie} onChange={(e) => setFunctie(e.target.value)} placeholder="Bijvoorbeeld elektromonteur" list="functies" />
              <datalist id="functies">{FUNCTIES.map((f) => <option key={f} value={f} />)}</datalist>
            </label>
            <label className="field">
              <span>Waar zoek je?</span>
              <select value={regio} onChange={(e) => setRegio(e.target.value)}>
                {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <div className="field">
              <span>Hoe ver wil je reizen?</span>
              <div className="chips">{DISTANCES.map((d) => <Chip key={d} active={afstand === d} onClick={() => setAfstand(d)}>{distLabel(d)}</Chip>)}</div>
            </div>
            <label className="field">
              <span>Naam van je zoekprofiel <em>(optioneel)</em></span>
              <input value={naam} onChange={(e) => setNaam(e.target.value)} placeholder={autoName({ ...emptyFilters(), functie: functie.trim(), regio })} maxLength={40} />
            </label>
            <Btn full kind="yellow" onClick={finish}>Laat me vacatures zien</Btn>
            <button className="skip dark" onClick={close}>Overslaan, ik begin direct</button>
          </>
        )}
      </div>
    </div>
  )
}
