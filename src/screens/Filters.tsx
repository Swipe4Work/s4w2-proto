import { useMemo, useState } from 'react'
import { CITY_NAMES, DISTANCES, FUNCTIES, type Filters, autoName, distLabel, emptyFilters, filterChips, search } from '../data'
import { go } from '../router'
import { type SearchProfile, actions, useStore } from '../store'
import { Btn, Chip, Icon, Sheet, Switch, toast } from '../ui'
import { AccountModal } from './ProfileBuilder'

/** Dé filters: gebruikt door zoeken én door zoekprofielen. */
export function FilterForm({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const set = (p: Partial<Filters>) => onChange({ ...value, ...p })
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
        <span>Minimaal salaris: <b>{value.minSalary ? `€${value.minSalary.toLocaleString('nl-NL')}` : 'maakt niet uit'}</b></span>
        <input type="range" min={0} max={5000} step={250} value={value.minSalary} onChange={(e) => set({ minSalary: Number(e.target.value) })} />
      </div>
      <div className="field">
        <span>Minimaal aantal uur: <b>{value.minHours ? `${value.minHours} uur` : 'maakt niet uit'}</b></span>
        <input type="range" min={0} max={40} step={4} value={value.minHours} onChange={(e) => set({ minHours: Number(e.target.value) })} />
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
export function FilterSheet({ open, onClose, value, onChange }: { open: boolean; onClose: () => void; value: Filters; onChange: (f: Filters) => void }) {
  const count = useMemo(() => search(value).length, [value])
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
  const count = useMemo(() => search(prefs).length, [prefs])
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
    toast(editing ? 'Zoekprofiel opgeslagen' : `Zoekprofiel "${finalName}" opgeslagen`, editing ? undefined : { label: 'Bekijk in Ontdek', run: () => go('/feed') })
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
      <AccountModal open={building} onClose={() => setBuilding(false)} onDone={() => setScout(true)} title="Eerst even je profiel" intro="Om gescout te kunnen worden hebben we je profiel nodig. Je naam blijft verborgen voor werkgevers tot jij reageert." cta="Profiel opslaan en scouting aan" />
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
      <p>Een zoekprofiel is een opgeslagen zoekopdracht. Je geeft het een naam en kiest wat je zoekt: functie, regio, afstand, salaris en uren. Wij tonen daarna de passende vacatures in <b>Ontdek</b> en melden het als er nieuwe bijkomen.</p>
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
