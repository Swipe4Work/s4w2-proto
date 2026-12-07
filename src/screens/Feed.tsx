import { useMemo, useRef, useState } from 'react'
import { DISTANCES, type Vacancy, agoLabel, distLabel, search } from '../data'
import { go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, Meta, TopBar, VacancyArt, toast } from '../ui'

function SwipeCard({ v, regio, onSaved, nudge }: { v: Vacancy; regio: string; onSaved: (v: Vacancy) => void; nudge: boolean }) {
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
          className={`vcard feed${nudge && dx === 0 ? ' nudge' : ''}`}
          style={{ transform: `translateX(${dx}px)`, transition: drag.current?.lock === 'x' ? 'none' : 'transform .25s var(--ease)' }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { drag.current = null; setDx(0) }}
          onClick={() => { if (!moved.current) go('/vacature/' + v.id) }}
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

export function Feed() {
  const st = useStore()
  const active = st.profiles.find((p) => p.id === st.activeProfileId) ?? st.profiles[0]
  const [picker, setPicker] = useState(false)
  const [shown, setShown] = useState(12)
  const prefs = active?.prefs ?? { functie: '', regio: '', afstand: 999 }

  const list = useMemo(
    () => search(prefs).filter(({ v }) => !st.saved.includes(v.id) && !st.apps.some((a) => a.vacancyId === v.id)),
    [prefs.functie, prefs.regio, prefs.afstand, st.saved, st.apps], // eslint-disable-line react-hooks/exhaustive-deps
  )

  function saved(v: Vacancy) {
    actions.hintSeen()
    actions.toggleSave(v.id)
    toast(`${v.title} bewaard`, { label: 'Ongedaan', run: () => actions.toggleSave(v.id) })
  }

  const next = DISTANCES.find((d) => d > prefs.afstand)

  return (
    <>
      <TopBar
        title="Ontdek"
        right={<a className="top-link" href="#/bewaard"><Icon n="bookmark" size={18} />{st.saved.length}</a>}
      />
      <div className="feed-head">
        <button className="profile-pill" onClick={() => setPicker(!picker)}>
          <Icon n="sliders" size={16} />
          <span>
            <b>{active?.name ?? 'Mijn zoekopdracht'}</b>
            <small>{[prefs.functie || 'Alle functies', prefs.regio, distLabel(prefs.afstand)].filter(Boolean).join(' · ')}</small>
          </span>
        </button>
        {picker && (
          <div className="picker card">
            {st.profiles.map((p) => (
              <button key={p.id} className={p.id === st.activeProfileId ? 'on' : ''} onClick={() => { actions.setActive(p.id); setPicker(false) }}>
                <b>{p.name}</b>
                <small>{[p.prefs.functie || 'Alle functies', p.prefs.regio, distLabel(p.prefs.afstand)].join(' · ')}</small>
              </button>
            ))}
            <a href="#/profiel">Zoekprofielen beheren</a>
          </div>
        )}
        {!st.hintSeen && list.length > 0 && <p className="hint"><Icon n="arrow" size={14} /> Swipe een vacature naar rechts om hem te bewaren. Niet interessant? Scroll gewoon door.</p>}
      </div>

      <div className="feed-list">
        {list.slice(0, shown).map(({ v }, i) => <SwipeCard key={v.id} v={v} regio={prefs.regio} onSaved={saved} nudge={!st.hintSeen && i === 0} />)}

        {list.length === 0 && (
          <div className="empty">
            <span className="empty-emoji">🔍</span>
            <h3>Je hebt alles gezien!</h3>
            <p>Er zijn geen nieuwe vacatures meer die bij deze zoekopdracht passen.</p>
            {next && active && (
              <Btn kind="yellow" onClick={() => actions.patchSearchProfile(active.id, { prefs: { ...prefs, afstand: next } })}>Zoek binnen {distLabel(next)}</Btn>
            )}
            <Btn kind="ghost" to={`/zoeken?regio=${prefs.regio}`}>Zelf zoeken met filters</Btn>
          </div>
        )}
        {list.length > shown && (
          <div className="feed-end">
            <p>Nog {list.length - shown} vacatures in deze zoekopdracht</p>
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
    </>
  )
}
