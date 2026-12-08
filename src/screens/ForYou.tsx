import { useEffect, useRef, useState } from 'react'
import { type Vacancy, agoLabel, distanceTo, hoursLabel, photoOf, salaryLabel, sectorOf, search } from '../data'
import { type Route, go, href } from '../router'
import { type SearchProfile, type State, actions, useStore } from '../store'
import { startApply } from '../auth'
import { Icon, TopBar, toast, useDesktop } from '../ui'
import { DetailDrawer } from './Detail'
import { NoProfile } from './Filters'

type Item = { v: Vacancy; via: SearchProfile; total: number; others: number }

/** Nieuwe, nog niet geziene vacatures die bij een van je zoekprofielen passen. Wordt één keer per bezoek vastgelegd, zodat de lijst niet onder je vingers verschuift. */
function build(st: State, limit = 40): Item[] {
  const found = new Map<string, { v: Vacancy; ps: SearchProfile[] }>()
  const totals: Record<string, number> = {}
  for (const p of st.profiles) {
    const all = search(p.prefs)
    totals[p.id] = all.length
    for (const { v } of all) {
      if (st.seen.includes(v.id) || st.saved.includes(v.id) || st.apps.some((a) => a.vacancyId === v.id)) continue
      const e = found.get(v.id)
      if (e) e.ps.push(p)
      else found.set(v.id, { v, ps: [p] })
    }
  }
  return [...found.values()]
    .sort((a, b) => a.v.daysAgo - b.v.daysAgo)
    .slice(0, limit)
    .map(({ v, ps }) => ({ v, via: ps[0], total: totals[ps[0].id], others: ps.length - 1 }))
}

export function Feed({ route }: { route: Route }) {
  const st = useStore()
  if (!st.profiles.length) {
    return (
      <>
        <TopBar title="Voor jou" />
        <div className="pad"><NoProfile /></div>
      </>
    )
  }
  // Nieuw zoekprofiel of andere filters? Dan stellen we de lijst opnieuw samen.
  const sig = st.profiles.map((p) => p.id + JSON.stringify(p.prefs)).join('|')
  return <ForYou key={sig} route={route} />
}

function ForYou({ route }: { route: Route }) {
  const st = useStore()
  const desktop = useDesktop()
  const [items] = useState(() => build(st))
  const scroller = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)
  const [burst, setBurst] = useState<string | null>(null)
  const selectedId = desktop ? route.q.get('v') : null
  const open = (id: string) => (desktop ? go(`/feed?v=${id}`, !!route.q.get('v')) : go('/vacature/' + id))
  const regio = (st.profiles.find((p) => p.id === st.activeProfileId) ?? st.profiles[0])?.prefs.regio ?? ''

  // Een vacature telt als gezien zodra hij even in beeld is geweest.
  useEffect(() => {
    const root = scroller.current
    if (!root) return
    const timers = new Map<Element, number>()
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement
        if (e.isIntersecting) {
          setIdx(Number(el.dataset.idx))
          if (el.dataset.vid) timers.set(el, window.setTimeout(() => actions.markSeen([el.dataset.vid!]), 900))
        } else {
          clearTimeout(timers.get(el))
          timers.delete(el)
        }
      }
    }, { root, threshold: 0.7 })
    root.querySelectorAll('[data-idx]').forEach((el) => io.observe(el))
    return () => { io.disconnect(); timers.forEach(clearTimeout) }
  }, [])

  const step = (dir: 1 | -1) => scroller.current?.scrollBy({ top: dir * scroller.current.clientHeight, behavior: 'smooth' })
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (selectedId || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); step(1) }
      if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); step(-1) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [selectedId])

  function save(v: Vacancy) {
    actions.hintSeen()
    const was = st.saved.includes(v.id)
    actions.toggleSave(v.id)
    if (was) return toast('Verwijderd uit bewaard')
    toast(
      st.profile.created ? `${v.title} bewaard` : `${v.title} bewaard op dit apparaat`,
      st.profile.created ? { label: 'Ongedaan', run: () => actions.toggleSave(v.id) } : { label: 'Veilig bewaren', run: () => go('/bewaard') },
    )
  }
  function twice(v: Vacancy) {
    if (st.saved.includes(v.id)) return
    save(v)
    setBurst(v.id)
    setTimeout(() => setBurst(null), 800)
  }
  async function share(v: Vacancy) {
    const url = window.location.href.split('#')[0] + '#/vacature/' + v.id
    const text = `Dit lijkt me iets voor jou: ${v.title} bij ${v.company} in ${v.city}`
    if (navigator.share) { try { await navigator.share({ title: v.title, text, url }) } catch { /* geannuleerd */ } }
    else window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank')
  }

  const have = st.profile.skills.map((s) => s.toLowerCase())
  const left = Math.max(0, items.length - idx)

  return (
    <div className="browse fy-browse">
      <div className={`fy-wrap${idx >= items.length ? ' light' : ''}`}>
        <header className="fy-top">
          <h1>Voor jou</h1>
          <span className="fy-count">{idx < items.length ? `${idx + 1} van ${items.length} nieuw` : 'Je bent bij'}</span>
        </header>
        {desktop && items.length > 0 && (
          <div className="fy-nav">
            <button className="icon-btn" aria-label="Vorige vacature" disabled={idx === 0} onClick={() => step(-1)}><Icon n="up" /></button>
            <button className="icon-btn" aria-label="Volgende vacature" disabled={idx >= items.length} onClick={() => step(1)}><Icon n="down" /></button>
          </div>
        )}
        <div className="fy-scroll" ref={scroller} tabIndex={-1}>
          {items.map(({ v, via, total, others }, i) => {
            const saved = st.saved.includes(v.id)
            const d = regio ? distanceTo(v, regio) : null
            return (
              <article key={v.id} className="fy-slide" data-idx={i} data-vid={v.id} style={{ backgroundImage: `url(${photoOf(v)})` }} onDoubleClick={() => twice(v)}>
                <div className="fy-shade" />
                <div className="fy-content">
                  <a className="fy-via" href={href(`/zoeken?profiel=${via.id}`)} onDoubleClick={(e) => e.stopPropagation()}>
                    <Icon n="spark" size={15} />
                    <span>Via <b>{via.name}</b>{others > 0 ? ` en ${others} ${others === 1 ? 'ander profiel' : 'andere profielen'}` : ''}</span>
                    <em>Alle {total} <Icon n="arrow" size={14} /></em>
                  </a>
                  <div className="fy-tags">
                    {v.daysAgo <= 1 && <span className="fy-tag new">Nieuw</span>}
                    <span className="fy-tag">{agoLabel(v.daysAgo)}</span>
                    <span className="fy-tag">{sectorOf(v).short}</span>
                    {v.remote !== 'Op locatie' && <span className="fy-tag">{v.remote}</span>}
                  </div>
                  <p className="fy-company"><span className="fy-logo" style={{ background: sectorOf(v).bg, color: sectorOf(v).fg }}>{v.company.replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</span>{v.company}<span className="fy-ok" title="Geverifieerde werkgever"><Icon n="check" size={11} /></span></p>
                  <h2 className="fy-title">{v.title}</h2>
                  <ul className="fy-facts">
                    <li className="big"><Icon n="euro" size={18} /><b>{salaryLabel(v)}</b><small>per maand</small></li>
                    <li><Icon n="clock" size={18} /><b>{hoursLabel(v)}</b><small>per week</small></li>
                    <li><Icon n="pin" size={18} /><b>{v.city}</b><small>{d ? `${d} km van ${regio}` : v.contract}</small></li>
                  </ul>
                  <p className="fy-skills">
                    {v.skills.slice(0, 4).map((s) => <span key={s} className={have.includes(s.toLowerCase()) ? 'ok' : ''}>{have.includes(s.toLowerCase()) && <Icon n="check" size={11} />}{s}</span>)}
                  </p>
                  <div className="fy-actions" onDoubleClick={(e) => e.stopPropagation()}>
                    <button className="fy-btn ghost" onClick={() => open(v.id)}>Details</button>
                    <button className="fy-btn apply" onClick={() => startApply(v.id)}>Solliciteer direct <Icon n="arrow" size={16} /></button>
                  </div>
                </div>
                <div className="fy-rail" onDoubleClick={(e) => e.stopPropagation()}>
                  <button className={`fy-rbtn${saved ? ' on' : ''}`} aria-label={saved ? 'Verwijder uit bewaard' : 'Bewaar'} onClick={() => save(v)}><Icon n="bookmark" size={24} fill={saved} /><small>{saved ? 'Bewaard' : 'Bewaar'}</small></button>
                  <button className="fy-rbtn" aria-label="Delen" onClick={() => share(v)}><Icon n="share" size={22} /><small>Deel</small></button>
                </div>
                {burst === v.id && <span className="fy-burst" aria-hidden><Icon n="bookmark" size={96} fill /></span>}
                {i === 0 && !st.hintSeen && <p className="fy-hint"><Icon n="down" size={16} /> Scroll door · dubbel tikken bewaart</p>}
              </article>
            )
          })}

          <section className="fy-slide fy-end" data-idx={items.length}>
            <div className="fy-end-in">
              <span className="empty-emoji">{items.length ? '🎉' : '🔍'}</span>
              <h2>{items.length ? 'Je bent helemaal bij' : 'Niets nieuws voor je'}</h2>
              <p>{items.length ? 'Dat waren alle nieuwe vacatures die bij je zoekprofielen passen.' : 'Er zijn geen nieuwe vacatures meer die je nog niet gezien hebt.'} We laten het weten zodra er nieuwe bijkomen.</p>
              <div className="fy-end-btns">
                <a className="btn btn-yellow" href={href('/zoeken')}><span>Zelf zoeken</span><i className="btn-arrow"><Icon n="arrow" size={16} /></i></a>
                <a className="btn btn-ghost" href={href('/bewaard')}><span>Bewaard ({st.saved.length})</span></a>
              </div>
              <div className="fy-end-profiles">
                <p className="kicker">Je zoekprofielen</p>
                {st.profiles.map((p) => <a key={p.id} className="chip" href={href(`/zoeken?profiel=${p.id}`)}>{p.name} <Icon n="arrow" size={12} /></a>)}
              </div>
            </div>
          </section>
        </div>
        {left > 0 && !desktop && <span className="sr-only" aria-live="polite">{left} nieuwe vacatures</span>}
      </div>
      {desktop && selectedId && <DetailDrawer vid={selectedId} ids={items.map((x) => x.v.id)} route={route} onNav={open} onClose={() => go('/feed')} />}
    </div>
  )
}
