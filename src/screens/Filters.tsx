import { useMemo, useState } from 'react'
import { CITY_NAMES, CONTRACTS, DISTANCES, EXPS, FUNCTIES, type Filters, HOURS_BOUNDS, LEVELS, POSTED, REMOTES, SAL_BOUNDS, SIZES, autoName, distLabel, emptyFilters, filterChips, search } from '../data'
import { go } from '../router'
import { type SearchProfile, actions, useStore } from '../store'
import { Btn, Chip, Icon, Sheet, Switch, toast } from '../ui'
import { AccountModal } from './ProfileBuilder'

/** Slider met twee handvatten (van–tot). */
function RangeSlider({ min, max, step, value, onChange, label }: { min: number; max: number; step: number; value: [number, number]; onChange: (v: [number, number]) => void; label: string }) {
  const pct = (n: number) => ((n - min) / (max - min)) * 100
  const [lo, hi] = value
  return (
    <div className="range">
      <div className="track" />
      <div className="fill" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
      <input type="range" min={min} max={max} step={step} value={lo} aria-label={`${label}, van`} style={{ zIndex: lo > (min + max) / 2 ? 3 : 2 }}
        onChange={(e) => onChange([Math.min(Number(e.target.value), hi - step), hi])} />
      <input type="range" min={min} max={max} step={step} value={hi} aria-label={`${label}, tot`} style={{ zIndex: 2 }}
        onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo + step)])} />
    </div>
  )
}

function MultiChips({ options, value, onChange, suffix = '' }: { options: string[]; value: string[]; onChange: (v: string[]) => void; suffix?: string }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <Chip key={o} active={value.includes(o)} onClick={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])}>{o}{suffix}</Chip>
      ))}
    </div>
  )
}

/** Dé filters: gebruikt door zoeken én door zoekprofielen. */
export function FilterForm({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const set = (p: Partial<Filters>) => onChange({ ...value, ...p })
  const eur = (n: number) => `€${n.toLocaleString('nl-NL')}`
  const salText = value.salMin <= SAL_BOUNDS[0] ? 'maakt niet uit' : `minimaal ${eur(value.salMin)}`
  const hText = value.hMin <= HOURS_BOUNDS[0] && value.hMax >= HOURS_BOUNDS[1] ? 'maakt niet uit' : `${value.hMin} – ${value.hMax} uur`
  return (
    <div className="filter-form">
      <label className="field">
        <span>Functie</span>
        <input value={value.functie} onChange={(e) => set({ functie: e.target.value })} placeholder="Bijvoorbeeld elektromonteur" list="functies-f" />
        <datalist id="functies-f">{FUNCTIES.map((f) => <option key={f} value={f} />)}</datalist>
      </label>
      <label className="field">
        <span>Regio</span>
        <select value={value.regio} onChange={(e) => set({ regio: e.target.value })}>
          <option value="">Heel Nederland</option>
          {CITY_NAMES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      {value.regio && (
        <div className="field">
          <span>Afstand</span>
          <div className="chips">{DISTANCES.map((d) => <Chip key={d} active={value.afstand === d} onClick={() => set({ afstand: d })}>{distLabel(d)}</Chip>)}</div>
        </div>
      )}
      <div className="field">
        <span>Salaris per maand: <b>{salText}</b></span>
        <div className="range single">
          <div className="track" />
          <div className="fill" style={{ left: `${((value.salMin - SAL_BOUNDS[0]) / (SAL_BOUNDS[1] - SAL_BOUNDS[0])) * 100}%`, right: 0 }} />
          <input type="range" min={SAL_BOUNDS[0]} max={SAL_BOUNDS[1]} step={100} value={value.salMin} aria-label="Minimaal salaris" onChange={(e) => set({ salMin: Number(e.target.value), salMax: SAL_BOUNDS[1] })} />
        </div>
      </div>
      <div className="field">
        <span>Uren per week: <b>{hText}</b></span>
        <RangeSlider min={HOURS_BOUNDS[0]} max={HOURS_BOUNDS[1]} step={4} value={[value.hMin, value.hMax]} onChange={([a, b]) => set({ hMin: a, hMax: b })} label="Uren" />
      </div>
      <div className="field"><span>Bedrijfsgrootte</span><MultiChips options={SIZES} suffix=" medew." value={value.sizes} onChange={(sizes) => set({ sizes })} /></div>
      <div className="field"><span>Dienstverband</span><MultiChips options={CONTRACTS} value={value.contracts} onChange={(contracts) => set({ contracts })} /></div>
      <div className="field"><span>Opleidingsniveau</span><MultiChips options={LEVELS} value={value.levels} onChange={(levels) => set({ levels })} /></div>
      <div className="field"><span>Werkervaring</span><MultiChips options={EXPS} value={value.exps} onChange={(exps) => set({ exps })} /></div>
      <div className="field"><span>Thuiswerken</span><MultiChips options={REMOTES} value={value.remote} onChange={(remote) => set({ remote })} /></div>
      <div className="field">
        <span>Geplaatst</span>
        <div className="chips">{POSTED.map(([d, l]) => <Chip key={d} active={value.maxAge === d} onClick={() => set({ maxAge: d })}>{l}</Chip>)}</div>
      </div>
    </div>
  )
}

/** Verwijderbare chips met de actieve filters. */
export function ChipsRow({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const chips = filterChips(value)
  if (!chips.length) return null
  return (
    <div className="chips-row">
      {chips.map((c) => (
        <button key={c.key} className="fchip" onClick={() => onChange({ ...value, ...c.clear })} aria-label={`Verwijder filter ${c.label}`}>
          {c.label} <Icon n="x" size={12} />
        </button>
      ))}
      {chips.length > 1 && <button className="link" onClick={() => onChange({ ...emptyFilters(), afstand: value.afstand })}>Alles wissen</button>}
    </div>
  )
}

/** Overlay (zijpaneel op desktop, sheet op mobiel) voor het filteren op de zoekpagina. */
/** Vaste filterkolom naast de resultaten (groot scherm). */
export function FilterPanel({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const active = filterChips(value).length > 0
  return (
    <aside className="filter-panel" aria-label="Filters">
      <div className="fp-head">
        <h2>Filters</h2>
        {active && <button className="link" onClick={() => onChange(emptyFilters())}>Alles wissen</button>}
      </div>
      <FilterForm value={value} onChange={onChange} />
    </aside>
  )
}

export function FilterSheet({ open, onClose, value, onChange }: { open: boolean; onClose: () => void; value: Filters; onChange: (f: Filters) => void }) {
  const blocked = useStore().blocked
  const count = useMemo(() => search(value).length, [value, blocked]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet open={open} onClose={onClose} title="Filters"
      footer={<>
        <button className="link" onClick={() => onChange(emptyFilters())}>Alles wissen</button>
        <Btn kind="yellow" onClick={onClose}>Toon {count} {count === 1 ? 'vacature' : 'vacatures'}</Btn>
      </>}>
      <FilterForm value={value} onChange={onChange} />
    </Sheet>
  )
}

/** Eén plek om een zoekprofiel te maken of aan te passen: naam, filters, meldingen en scouting. */
export function ProfileEditor({ open, onClose, profile, initial, onSaved }: { open: boolean; onClose: () => void; profile?: SearchProfile | null; initial?: Filters; onSaved?: () => void }) {
  const st = useStore()
  const base = profile?.prefs ?? initial ?? emptyFilters()
  const [name, setName] = useState(profile?.name ?? '')
  const [prefs, setPrefs] = useState<Filters>(base)
  const [notify, setNotify] = useState(profile?.notify ?? true)
  const [scout, setScout] = useState(profile?.scout ?? false)
  const [building, setBuilding] = useState(false)
  const count = useMemo(() => search(prefs).length, [prefs, st.blocked]) // eslint-disable-line react-hooks/exhaustive-deps
  const editing = !!profile

  function toggleScout(v: boolean) {
    if (v && !st.profile.created) setBuilding(true)
    else setScout(v)
  }
  function save() {
    const finalName = name.trim() || autoName(prefs)
    if (profile) actions.patchSearchProfile(profile.id, { name: finalName, prefs, notify, scout })
    else {
      const id = actions.addSearchProfile(finalName, prefs)
      actions.patchSearchProfile(id, { notify, scout })
    }
    toast(editing ? 'Zoekprofiel opgeslagen' : `Zoekprofiel "${finalName}" opgeslagen`, editing ? undefined : { label: 'Bekijk Voor jou', run: () => go('/feed') })
    onSaved?.()
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={editing ? 'Zoekprofiel beheren' : initial && JSON.stringify(initial) !== JSON.stringify(emptyFilters()) ? 'Sla op als zoekprofiel' : 'Nieuw zoekprofiel'}
      footer={<>
        {editing ? <button className="link danger" onClick={() => { actions.deleteSearchProfile(profile!.id); toast('Zoekprofiel verwijderd'); onClose() }}>Verwijderen</button> : <span />}
        <Btn kind="yellow" onClick={save}>{editing ? 'Opslaan' : 'Zoekprofiel opslaan'}</Btn>
      </>}>
      <label className="field">
        <span>Naam van dit zoekprofiel</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={autoName(prefs)} maxLength={40} />
      </label>

      <h3 className="sheet-h">Waar zoek je naar?</h3>
      <FilterForm value={prefs} onChange={setPrefs} />
      <p className="match-count"><b>{count}</b> {count === 1 ? 'vacature past' : 'vacatures passen'} nu bij dit zoekprofiel</p>

      <h3 className="sheet-h">Meldingen en scouting</h3>
      <div className="opt-row">
        <span><b>Meld nieuwe vacatures</b><small className="muted block">Per mail of push zodra er iets nieuws binnenkomt.</small></span>
        <Switch on={notify} onChange={setNotify} label="Meldingen" />
      </div>
      <div className="opt-row">
        <span><b>Laat werkgevers mij scouten</b><small className="muted block">Werkgevers met een vacature die hierbij past zien jou anoniem en kunnen een seintje sturen.</small></span>
        <Switch on={scout} onChange={toggleScout} label="Scouting" />
      </div>
      <AccountModal open={building} onClose={() => setBuilding(false)} onDone={() => setScout(true)} title="Eerst even een account" intro="Om gescout te kunnen worden hebben we een account nodig. Je naam blijft verborgen voor werkgevers tot jij reageert." cta="Account maken en scouting aan" />
    </Sheet>
  )
}

/** Uitleg + eerste stap voor wie nog geen zoekprofiel heeft. */
export function NoProfile({ compact }: { compact?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
    <div className={`noprofile${compact ? ' compact' : ''}`}>
      <span className="empty-emoji">🎯</span>
      <h2>Wat is een zoekprofiel?</h2>
      <p>Een zoekprofiel is een opgeslagen zoekopdracht. Je geeft het een naam en kiest wat je zoekt: functie, regio, afstand, salaris en uren. Wij tonen daarna de passende vacatures in <b>Voor jou</b> en melden het als er nieuwe bijkomen.</p>
      <ul className="np-points">
        <li><b>Meerdere profielen</b><span>Voor jezelf op een andere locatie, of voor iemand anders.</span></li>
        <li><b>Meldingen per profiel</b><span>Je bepaalt zelf voor welk profiel je een seintje wilt.</span></li>
        <li><b>Scouting per profiel</b><span>Werkgevers kunnen je (anoniem) vinden voor de profielen die jij kiest.</span></li>
      </ul>
      <Btn kind="yellow" onClick={() => setOpen(true)}>Mijn eerste zoekprofiel instellen</Btn>
      <div className="np-alt">
        <button className="link" onClick={() => actions.showWelcome()}>Laat ons profielen voorstellen op basis van je cv</button>
        <a className="link" href="#/zoeken">Of zoek eerst zelf, bewaren kan altijd</a>
      </div>
    </div>
    {open && <ProfileEditor open onClose={() => setOpen(false)} initial={emptyFilters()} />}
    </>
  )
}
