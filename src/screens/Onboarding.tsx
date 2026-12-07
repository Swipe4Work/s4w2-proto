import { useState } from 'react'
import logo from '../assets/logo.svg'
import { CITY_NAMES, DISTANCES, FUNCTIES, autoName, distLabel, emptyFilters } from '../data'
import { go } from '../router'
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

export function Onboarding() {
  const [step, setStep] = useState<'intro' | 'cv' | 'vragen'>('intro')
  const [reading, setReading] = useState(false)
  const [cv, setCv] = useState<Cv | null>(null)
  const [functie, setFunctie] = useState('')
  const [regio, setRegio] = useState('Groningen')
  const [afstand, setAfstand] = useState(50)
  const [naam, setNaam] = useState('')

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
    go('/feed', true)
  }

  if (step === 'intro')
    return (
      <div className="onb-bg navy"><div className="onb onb-intro">
        <img className="onb-logo" src={logo} alt="Swipe4Work" />
        <div className="onb-hero">
          <p className="kicker">Swipe. Match. Work.</p>
          <h1>Vind werk dat <em>écht</em> bij je past</h1>
          <p className="lead">Bekijk direct vacatures bij jou in de buurt. Geen account, geen cv, geen motivatiebrief. Solliciteren doe je pas als je iets leuks hebt gevonden.</p>
        </div>
        <ul className="usp">
          <li><b>Leuk</b> Scroll door de feed en swipe wat je aanspreekt</li>
          <li><b>Eerlijk</b> Werkgevers zien pas wie je bent als jij dat wil</li>
          <li><b>Snel</b> In een minuut in de feed, in een paar tikken gesolliciteerd</li>
        </ul>
        <div className="onb-actions">
          <Btn full kind="yellow" onClick={() => setStep('cv')}>Start met zoeken</Btn>
        </div>
      </div></div>
    )

  if (step === 'cv')
    return (
      <div className="onb-bg"><div className="onb">
        <button className="icon-btn back" aria-label="Terug" onClick={() => setStep('intro')}><Icon n="back" /></button>
        <h1>Zal ik een voorzet doen?</h1>
        <p className="lead">Upload je cv en wij stellen een zoekprofiel voor. Dat is helemaal optioneel.</p>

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
            <p className="muted">Zo zoeken we je eerste vacatures. Klopt dit niet? Pas het op de volgende stap aan.</p>
            <div className="chips">
              <Chip>{cv.functie}</Chip>
              <Chip>{cv.regio}</Chip>
              {cv.skills.map((s) => <Chip key={s}>{s}</Chip>)}
            </div>
          </div>
        )}

        <div className="onb-actions">
          {cv ? (
            <Btn full kind="yellow" onClick={() => setStep('vragen')}>Ziet er goed uit</Btn>
          ) : (
            <Btn full kind="ghost" arrow={false} onClick={() => setStep('vragen')}>Liever geen cv, ik beantwoord 2 vragen</Btn>
          )}
        </div>
      </div></div>
    )

  return (
    <div className="onb-bg"><div className="onb">
      <button className="icon-btn back" aria-label="Terug" onClick={() => setStep('cv')}><Icon n="back" /></button>
      <h1>Twee vragen, en je bent erin</h1>
      <p className="lead">Je ziet meteen alle vacatures in jouw regio. Zoek je iets specifieks? Vul dan een functie in.</p>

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
        <div className="chips">
          {DISTANCES.map((d) => <Chip key={d} active={afstand === d} onClick={() => setAfstand(d)}>{distLabel(d)}</Chip>)}
        </div>
      </div>

      <label className="field">
        <span>Geef je zoekprofiel een naam <em>(optioneel)</em></span>
        <input value={naam} onChange={(e) => setNaam(e.target.value)} placeholder={autoName({ ...emptyFilters(), functie: functie.trim(), regio })} maxLength={40} />
        <small className="muted">Je kunt later meerdere zoekprofielen maken, bijvoorbeeld voor een andere regio of voor iemand anders.</small>
      </label>

      <div className="onb-actions">
        <Btn full kind="yellow" onClick={finish}>Laat me vacatures zien</Btn>
      </div>
    </div></div>
  )
}
