import { useMemo, useState } from 'react'
import { type Filters, FUNCTIES, emptyFilters, filterChips, search } from '../data'
import { type Route, go } from '../router'
import { Btn, Icon, TopBar, VacancyCard, useDesktop } from '../ui'
import { Detail } from './Detail'
import { ChipsRow, FilterSheet, ProfileEditor } from './Filters'

export function Search({ route }: { route: Route }) {
  const desktop = useDesktop()
  const [f, setF] = useState<Filters>({
    ...emptyFilters(),
    functie: route.q.get('functie') ?? '',
    regio: route.q.get('regio') ?? '',
    afstand: Number(route.q.get('afstand')) || 50,
  })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [shown, setShown] = useState(20)

  const results = useMemo(() => search(f), [f])
  const chips = filterChips(f)
  const n = chips.filter((c) => c.key !== 'functie').length
  const selectedId = desktop ? route.q.get('v') ?? results[0]?.v.id : undefined
  const open = (id: string) => {
    if (!desktop) return go('/vacature/' + id)
    const q = new URLSearchParams(route.q)
    q.set('v', id)
    go(`/zoeken?${q}`, true)
  }
  const change = (next: Filters) => { setF(next); setShown(20) }

  return (
    <div className="split">
      <section className="split-list">
        <TopBar title="Zoeken" />
        <div className="list-pad">
          {route.q.get('bron') === 'ad' && (
            <div className="banner">
              <Icon n="spark" size={16} />
              <span>Je zoekopdracht is al voor je ingesteld, zodat je direct de vacatures ziet die bij de advertentie horen.</span>
            </div>
          )}

          <div className="searchbar">
            <Icon n="search" />
            <input value={f.functie} onChange={(e) => change({ ...f, functie: e.target.value })} placeholder="Zoek op functie, bijvoorbeeld monteur" list="functies2" aria-label="Zoek op functie" />
            <datalist id="functies2">{FUNCTIES.map((x) => <option key={x} value={x} />)}</datalist>
          </div>
          <div className="filter-bar">
            <button className="edit-btn" onClick={() => setFiltersOpen(true)}>
              <Icon n="sliders" size={16} /> Filters{n > 0 && <i className="count-badge">{n}</i>}
            </button>
            <span className="muted count">{results.length} {results.length === 1 ? 'vacature' : 'vacatures'}</span>
          </div>
          <ChipsRow value={f} onChange={change} />

          <button className="save-search" onClick={() => setSaving(true)}>
            <Icon n="bell" size={16} />
            <span><b>Bewaar als zoekprofiel</b><small>Krijg een melding bij nieuwe vacatures. Zelf zoeken verandert je zoekprofielen niet.</small></span>
            <Icon n="arrow" size={16} />
          </button>
        </div>

        <div className="list list-pad">
          {results.slice(0, shown).map(({ v }) => <VacancyCard key={v.id} v={v} regio={f.regio} compact onOpen={open} selected={v.id === selectedId} />)}
          {results.length > shown && <Btn kind="ghost" onClick={() => setShown(shown + 20)}>Toon meer ({results.length - shown})</Btn>}
          {results.length === 0 && (
            <div className="empty">
              <span className="empty-emoji">🤔</span>
              <h3>Niets gevonden</h3>
              <p>Probeer een grotere regio, een andere functie of misschien wat minder salaris.</p>
              <Btn kind="ghost" arrow={false} onClick={() => change({ ...emptyFilters(), afstand: 999 })}>Filters wissen</Btn>
            </div>
          )}
        </div>
      </section>

      {desktop && (
        <section className="split-detail">
          {selectedId ? <Detail key={selectedId} vid={selectedId} route={route} embedded /> : <div className="split-empty">Geen vacature geselecteerd</div>}
        </section>
      )}

      <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} value={f} onChange={change} />
      {saving && <ProfileEditor open onClose={() => setSaving(false)} initial={f} />}
    </div>
  )
}
