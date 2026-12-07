import { useMemo, useState } from 'react'
import { CITY_NAMES, DISTANCES, FUNCTIES, SECTORS, distLabel, search } from '../data'
import { type Route, go } from '../router'
import { actions } from '../store'
import { Btn, Chip, Icon, TopBar, VacancyCard, toast } from '../ui'

export function Search({ route }: { route: Route }) {
  const [functie, setFunctie] = useState(route.q.get('functie') ?? '')
  const [regio, setRegio] = useState(route.q.get('regio') ?? '')
  const [afstand, setAfstand] = useState(Number(route.q.get('afstand')) || 50)
  const [sectors, setSectors] = useState<number[]>([])
  const [minSalary, setMinSalary] = useState(0)
  const [minHours, setMinHours] = useState(0)
  const [shown, setShown] = useState(20)
  const [open, setOpen] = useState(route.q.get('bron') !== 'ad')

  const results = useMemo(
    () => search({ functie, regio, afstand }, { sectors, minSalary, minHours }),
    [functie, regio, afstand, sectors, minSalary, minHours],
  )
  const hasQuery = functie.trim() || regio

  function saveProfile() {
    const name = [functie.trim() || 'Alle functies', regio].filter(Boolean).join(' in ')
    actions.addSearchProfile(name, { functie: functie.trim(), regio, afstand })
    toast(`Zoekprofiel "${name}" opgeslagen`, { label: 'Bekijk', run: () => go('/profiel') })
  }

  return (
    <>
      <TopBar title="Zoeken" />
      <div className="pad">
        {route.q.get('bron') === 'ad' && (
          <div className="banner">
            <Icon n="spark" size={16} />
            <span>Je ziet vacatures voor <b>{functie || 'alle functies'}</b>{regio ? <> in <b>{regio}</b></> : null}. Je zoekopdracht is al voor je ingesteld.</span>
          </div>
        )}

        <div className="searchbar">
          <Icon n="search" />
          <input value={functie} onChange={(e) => setFunctie(e.target.value)} placeholder="Functie, bijvoorbeeld monteur" list="functies2" />
          <datalist id="functies2">{FUNCTIES.map((f) => <option key={f} value={f} />)}</datalist>
          <button className={`icon-btn${open ? ' on' : ''}`} aria-label="Filters" onClick={() => setOpen(!open)}><Icon n="sliders" /></button>
        </div>

        {open && (
          <div className="card filters">
            <label className="field">
              <span>Regio</span>
              <select value={regio} onChange={(e) => setRegio(e.target.value)}>
                <option value="">Heel Nederland</option>
                {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            {regio && (
              <div className="field">
                <span>Afstand</span>
                <div className="chips">{DISTANCES.map((d) => <Chip key={d} active={afstand === d} onClick={() => setAfstand(d)}>{distLabel(d)}</Chip>)}</div>
              </div>
            )}
            <div className="field">
              <span>Sector</span>
              <div className="chips">
                {SECTORS.map((s, i) => (
                  <Chip key={s.id} active={sectors.includes(i)} onClick={() => setSectors(sectors.includes(i) ? sectors.filter((x) => x !== i) : [...sectors, i])}>{s.emoji} {s.short}</Chip>
                ))}
              </div>
            </div>
            <div className="field">
              <span>Minimaal salaris: <b>{minSalary ? `€${minSalary.toLocaleString('nl-NL')}` : 'maakt niet uit'}</b></span>
              <input type="range" min={0} max={5000} step={250} value={minSalary} onChange={(e) => setMinSalary(Number(e.target.value))} />
            </div>
            <div className="field">
              <span>Minimaal aantal uur: <b>{minHours ? `${minHours} uur` : 'maakt niet uit'}</b></span>
              <input type="range" min={0} max={40} step={4} value={minHours} onChange={(e) => setMinHours(Number(e.target.value))} />
            </div>
          </div>
        )}

        <div className="results-head">
          <p><b>{results.length}</b> {results.length === 1 ? 'vacature' : 'vacatures'}</p>
          {hasQuery && <button className="link" onClick={saveProfile}><Icon n="bell" size={14} /> Bewaar als zoekprofiel</button>}
        </div>
        <p className="muted small-note">Zelf zoeken verandert je zoekprofiel niet. Wil je dit later terugvinden of meldingen krijgen? Bewaar het dan als zoekprofiel.</p>

        <div className="list">
          {results.slice(0, shown).map(({ v }) => <VacancyCard key={v.id} v={v} regio={regio} compact />)}
          {results.length > shown && <Btn kind="ghost" onClick={() => setShown(shown + 20)}>Toon meer ({results.length - shown})</Btn>}
          {results.length === 0 && (
            <div className="empty">
              <span className="empty-emoji">🤔</span>
              <h3>Niets gevonden</h3>
              <p>Probeer een grotere regio, een andere functie of misschien wat minder salaris.</p>
              <Btn kind="ghost" arrow={false} onClick={() => { setSectors([]); setMinSalary(0); setMinHours(0); setAfstand(999) }}>Filters verruimen</Btn>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
