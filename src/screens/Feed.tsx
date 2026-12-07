import { useMemo, useRef, useState } from 'react'
import { DISTANCES, type Filters, type Vacancy, agoLabel, distLabel, emptyFilters, filterChips, search } from '../data'
import { type Route, go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, Meta, TopBar, VacancyArt, toast, useDesktop } from '../ui'
import { DetailDrawer } from './Detail'
import { ChipsRow, FilterSheet, NoProfile, ProfileEditor } from './Filters'

function SwipeCard({ v, regio, onSaved, onOpen, selected, nudge }: { v: Vacancy; regio: string; onSaved: (v: Vacancy) => void; onOpen: (id: string) => void; selected: boolean; nudge: boolean }) {
  const [dx, setDx] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'fly' | 'collapse'>('idle')
  const drag = useRef<{ x: number; y: number; lock: '' | 'x' | 'y'; id: number } | null>(null)
  const moved = useRef(false)
  const THRESHOLD = 96

  function down(e: React.PointerEvent) {
    drag.current = { x: e.clientX, y: e.clientY, lock: '', id: e.pointerId }
    moved.current = false
  }
  function move(e: React.PointerEvent) {
    const d = drag.current
    if (!d) return
    const ddx = e.clientX - d.x
    const ddy = e.clientY - d.y
    if (!d.lock && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) {
      d.lock = Math.abs(ddx) > Math.abs(ddy) ? 'x' : 'y'
      if (d.lock === 'x') (e.currentTarget as HTMLElement).setPointerCapture(d.id)
    }
    if (d.lock === 'x') {
      moved.current = true
      setDx(Math.max(0, ddx))
    }
  }
  function up() {
    const d = drag.current
    drag.current = null
    if (!d || d.lock !== 'x') return
    if (dx > THRESHOLD) commit()
    else setDx(0)
  }
  function commit() {
    setPhase('fly')
    setDx(520)
    setTimeout(() => setPhase('collapse'), 180)
    setTimeout(() => onSaved(v), 480)
  }

  const progress = Math.min(1, dx / THRESHOLD)
  return (
    <div className={`swipe-wrap ${phase}`}>
      <div className="swipe-inner">
        <div className="swipe-bg" style={{ opacity: 0.25 + progress * 0.75 }}>
          <Icon n="bookmark" fill size={26} />
          <span>Bewaren</span>
        </div>
        <article
          className={`vcard feed${nudge && dx === 0 ? ' nudge' : ''}${selected ? ' sel' : ''}`}
          style={{ transform: `translateX(${dx}px)`, transition: drag.current?.lock === 'x' ? 'none' : 'transform .25s var(--ease)' }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { drag.current = null; setDx(0) }}
          onClick={() => { if (!moved.current) onOpen(v.id) }}
        >
          <VacancyArt v={v} tall />
          <div className="vcard-body">
            <p className="kicker">{v.company} · {agoLabel(v.daysAgo)}</p>
            <h3>{v.title}</h3>
            <Meta v={v} regio={regio} />
          </div>
          <button
            className="save-btn"
            aria-label="Bewaar"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); commit() }}
          >
            <Icon n="bookmark" />
          </button>
        </article>
      </div>
    </div>
  )
}

export function Feed({ route }: { route: Route }) {
  const st = useStore()
  if (!st.profiles.length) {
    return (
      <>
        <TopBar title="Ontdek" />
        <div className="pad"><NoProfile /></div>
      </>
    )
  }
  return <ProfileFeed route={route} />
}

function ProfileFeed({ route }: { route: Route }) {
  const st = useStore()
  const desktop = useDesktop()
  const active = st.profiles.find((p) => p.id === st.activeProfileId) ?? st.profiles[0]
  const [editing, setEditing] = useState<'edit' | 'new' | null>(null)
  const [shown, setShown] = useState(12)
  const base = active?.prefs ?? emptyFilters()
  const draft = active ? st.drafts[active.id] : undefined
  const prefs = draft ?? base
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(base)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const nFilters = filterChips(prefs).filter((c) => c.key !== 'functie').length

  const list = useMemo(
    () => search(prefs).filter(({ v }) => !st.saved.includes(v.id) && !st.apps.some((a) => a.vacancyId === v.id)),
    [prefs, st.saved, st.apps],
  )
  const selectedId = desktop ? route.q.get('v') : null
  const open = (id: string) => (desktop ? go(`/feed?v=${id}`, !!route.q.get('v')) : go('/vacature/' + id))

  function saved(v: Vacancy) {
    actions.hintSeen()
    actions.toggleSave(v.id)
    toast(`${v.title} bewaard`, { label: 'Ongedaan', run: () => actions.toggleSave(v.id) })
  }
  const next = DISTANCES.find((d) => d > prefs.afstand)
  const setPrefs = (f: Filters) => active && actions.setDraft(active.id, f)
  const saveInto = () => { if (active) { actions.patchSearchProfile(active.id, { prefs }); toast(`Opgeslagen in "${active.name}"`) } }

  return (
    <div className="browse">
      <section className="browse-main">
        <TopBar title="Ontdek" right={<a className="top-link" href="#/bewaard"><Icon n="bookmark" size={18} />{st.saved.length}</a>} />
        <div className="list-pad">
          <div className="pills" role="tablist" aria-label="Zoekprofielen">
            {st.profiles.map((p) => (
              <button key={p.id} role="tab" aria-selected={p.id === active?.id} className={`pill${p.id === active?.id ? ' on' : ''}`} onClick={() => actions.setActive(p.id)}>
                {p.name}{p.scout && <Icon n="eye" size={13} />}
              </button>
            ))}
            <button className="pill add" onClick={() => setEditing('new')}><Icon n="plus" size={14} /> Nieuw zoekprofiel</button>
          </div>
          <div className="pbar-row">
            <div className="btn-group">
              <button className="edit-btn" onClick={() => setFiltersOpen(true)}><Icon n="sliders" size={16} /> Filters{nFilters > 0 && <i className="count-badge">{nFilters}</i>}</button>
              <button className="ghost-btn" onClick={() => setEditing('edit')}>Zoekprofiel beheren</button>
            </div>
            <span className="muted count">{list.length} vacatures</span>
          </div>
          {active && <ChipsRow value={prefs} onChange={setPrefs} />}
          {dirty && active && (
            <p className="inline-save" role="status">
              <span>Niet opgeslagen in je zoekprofiel</span>
              <button className="link" onClick={() => actions.setDraft(active.id, null)}>Terugzetten</button>
              <button className="link" onClick={saveInto}>Opslaan in “{active.name}”</button>
              <button className="link strong" onClick={() => setEditing('new')}>Sla op als zoekprofiel</button>
            </p>
          )}
          {filterChips(prefs).length === 0 && <p className="muted small-note">Dit zoekprofiel toont alle vacatures. Gebruik de filters om te zoeken, en sla het op als je blij bent met het resultaat.</p>}
          {!st.hintSeen && list.length > 0 && <p className="hint"><Icon n="arrow" size={14} /> {desktop ? 'Klik op een vacature voor details, of op het bookmark-icoon om te bewaren. In de details bladder je met de pijltjestoetsen.' : 'Swipe een vacature naar rechts om hem te bewaren. Niet interessant? Scroll gewoon door.'}</p>}
        </div>

        <div className="feed-list">
          {list.slice(0, shown).map(({ v }, i) => <SwipeCard key={v.id} v={v} regio={prefs.regio} onSaved={saved} onOpen={open} selected={v.id === selectedId} nudge={!desktop && !st.hintSeen && i === 0} />)}

          {list.length === 0 && (
            <div className="empty">
              <span className="empty-emoji">🔍</span>
              <h3>Je hebt alles gezien!</h3>
              <p>Er zijn geen nieuwe vacatures meer die bij dit zoekprofiel passen.</p>
              {next && prefs.regio && active && <Btn kind="yellow" onClick={() => setPrefs({ ...prefs, afstand: next })}>Zoek binnen {distLabel(next)}</Btn>}
              <Btn kind="ghost" onClick={() => setEditing('edit')}>Zoekprofiel aanpassen</Btn>
            </div>
          )}
          {list.length > shown && (
            <div className="feed-end">
              <p>Nog {list.length - shown} vacatures in dit zoekprofiel</p>
              <Btn kind="yellow" onClick={() => setShown(shown + 12)}>Laad meer</Btn>
            </div>
          )}
          {list.length > 0 && list.length <= shown && (
            <div className="feed-end">
              <p>Dat waren ze voor nu</p>
              <Btn kind="ghost" to="/zoeken">Zelf zoeken met filters</Btn>
            </div>
          )}
        </div>
      </section>

      {desktop && selectedId && <DetailDrawer vid={selectedId} ids={list.map((x) => x.v.id)} route={route} onNav={open} onClose={() => go('/feed')} />}

            <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} value={prefs} onChange={setPrefs} />
      {editing && <ProfileEditor key={editing + (active?.id ?? '')} open onClose={() => setEditing(null)} profile={editing === 'edit' ? active : null} initial={editing === 'new' ? prefs : emptyFilters()} onSaved={() => { if (editing === 'new' && active) actions.setDraft(active.id, null) }} />}
    </div>
  )
}
