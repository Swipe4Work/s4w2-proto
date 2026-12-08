import { useEffect, useMemo, useState } from 'react'
import { type Filters, FUNCTIES, emptyFilters, filterChips, search } from '../data'
import { type Route, go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, TopBar, toast, useDesktop } from '../ui'
import { SwipeCard } from './Feed'
import { DetailDrawer } from './Detail'
import { ChipsRow, FilterPanel, FilterSheet, ProfileEditor } from './Filters'

export function Search({ route }: { route: Route }) {
  const st = useStore()
  const desktop = useDesktop()
  const fromUrl = ['functie', 'regio', 'afstand'].some((k) => route.q.has(k))
  // Geselecteerd zoekprofiel (bijvoorbeeld via een vacature in Voor jou)
  const profile = st.profiles.find((p) => p.id === route.q.get('profiel'))
  const pid = profile?.id ?? '__search'
  const [f, setF] = useState<Filters>(() =>
    profile
      ? st.drafts[profile.id] ?? profile.prefs
      : fromUrl
        ? { ...emptyFilters(), functie: route.q.get('functie') ?? '', regio: route.q.get('regio') ?? '', afstand: Number(route.q.get('afstand')) || 50 }
        : st.drafts.__search ?? emptyFilters(),
  )
  const dirty = !!profile && JSON.stringify(f) !== JSON.stringify(profile.prefs)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [managing, setManaging] = useState(false)
  const [shown, setShown] = useState(20)

  const results = useMemo(() => search(f).filter(({ v }) => !st.saved.includes(v.id)), [f, st.blocked, st.saved])
  const chips = filterChips(f)
  const n = chips.filter((c) => c.key !== 'functie').length
  const selectedId = desktop ? route.q.get('v') : null
  const open = (id: string) => {
    if (!desktop) return go('/vacature/' + id)
    const had = route.q.has('v')
    go(`/zoeken?${keep({ v: id })}`, had)
  }
  const close = () => {
    const q = keep()
    go(`/zoeken${q.toString() ? '?' + q : ''}`, true)
  }
  useEffect(() => { document.querySelector('.pills .pill.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }) }, [])
  const change = (next: Filters) => { setF(next); setShown(20); actions.setDraft(pid, next) }
  const pick = (id: string) => { if (id) actions.setActive(id); go(id ? `/zoeken?profiel=${id}` : '/zoeken', true) }
  const counts = useMemo(() => Object.fromEntries(st.profiles.map((p) => [p.id, search(p.prefs).length])), [st.profiles, st.blocked])
  const keep = (extra: Record<string, string> = {}) => { const q = new URLSearchParams(route.q); q.delete('v'); Object.entries(extra).forEach(([k, v]) => q.set(k, v)); return q }

  return (
    <div className="browse">
      {desktop && <FilterPanel value={f} onChange={change} />}
      <section className="browse-main">
        <TopBar title="Zoeken" />
        <div className="list-pad">
          {route.q.get('bron') === 'ad' && (
            <div className="banner">
              <Icon n="spark" size={16} />
              <span>Je zoekopdracht is al voor je ingesteld, zodat je direct de vacatures ziet die bij de advertentie horen.</span>
            </div>
          )}

          {st.profiles.length > 0 && (
            <div className="pills" role="tablist" aria-label="Zoekprofielen">
              <button role="tab" aria-selected={!profile} className={`pill${!profile ? ' on' : ''}`} onClick={() => pick('')}>Alle vacatures</button>
              {st.profiles.map((p) => (
                <button key={p.id} role="tab" aria-selected={p.id === profile?.id} className={`pill${p.id === profile?.id ? ' on' : ''}`} onClick={() => pick(p.id)}>
                  {p.name}{p.scout && <Icon n="eye" size={13} />}<i className="pill-count">{counts[p.id]}</i>
                </button>
              ))}
            </div>
          )}
          <div className="searchbar">
            <Icon n="search" />
            <input value={f.functie} onChange={(e) => change({ ...f, functie: e.target.value })} placeholder="Zoek op functie, bijvoorbeeld monteur" list="functies2" aria-label="Zoek op functie" />
            <datalist id="functies2">{FUNCTIES.map((x) => <option key={x} value={x} />)}</datalist>
          </div>
          <div className="filter-bar">
            <button className="edit-btn hide-desktop" onClick={() => setFiltersOpen(true)}>
              <Icon n="sliders" size={16} /> Filters{n > 0 && <i className="count-badge">{n}</i>}
            </button>
            {profile && <button className="ghost-btn" onClick={() => setManaging(true)}>Zoekprofiel beheren</button>}
            <span className="muted count">{results.length} {results.length === 1 ? 'vacature' : 'vacatures'}</span>
          </div>
          <ChipsRow value={f} onChange={change} />
          {profile && dirty ? (
            <p className="inline-save" role="status">
              <span>Niet opgeslagen in je zoekprofiel</span>
              <button className="link" onClick={() => { setF(profile.prefs); actions.setDraft(profile.id, null) }}>Terugzetten</button>
              <button className="link" onClick={() => { actions.patchSearchProfile(profile.id, { prefs: f }); toast(`Opgeslagen in "${profile.name}"`) }}>Opslaan in “{profile.name}”</button>
              <button className="link strong" onClick={() => setSaving(true)}>Sla op als nieuw zoekprofiel</button>
            </p>
          ) : !profile && chips.length > 0 && (
            <p className="inline-save">
              <span>Blij met dit resultaat?</span>
              <button className="link strong" onClick={() => setSaving(true)}>Sla op als zoekprofiel</button>
            </p>
          )}

        </div>

        <div className="list list-pad results-grid">
          {results.slice(0, shown).map(({ v }) => <SwipeCard key={v.id} v={v} regio={f.regio} onOpen={open} selected={v.id === selectedId} nudge={false} onSaved={(x) => { actions.toggleSave(x.id); toast(`${x.title} bewaard`, { label: 'Ongedaan', run: () => actions.toggleSave(x.id) }) }} />)}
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

      {desktop && selectedId && <DetailDrawer vid={selectedId} ids={results.map((x) => x.v.id)} route={route} onNav={open} onClose={close} />}

      <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} value={f} onChange={change} />
      {saving && <ProfileEditor open onClose={() => setSaving(false)} initial={f} />}
      {managing && profile && <ProfileEditor key={profile.id} open onClose={() => setManaging(false)} profile={profile} onSaved={() => go(`/zoeken?profiel=${profile.id}`, true)} />}
    </div>
  )
}
