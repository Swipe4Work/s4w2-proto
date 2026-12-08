import { useRef, useState } from 'react'
import { type Vacancy, distanceTo, hoursLabel, salaryLabel, sectorOf, vacancyById } from '../data'
import { type Route, go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, TopBar, VacancyArt, toast } from '../ui'
import { AccountNudge } from './ProfileBuilder'

/** Rij die je naar links kunt vegen om te verwijderen. */
function SwipeRemove({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  const [dx, setDx] = useState(0)
  const d = useRef<{ x: number; y: number; lock: '' | 'x' | 'y' } | null>(null)
  return (
    <div className="swipe-remove">
      <div className="sr-bg" style={{ opacity: Math.min(1, -dx / 96) }}><Icon n="trash" size={20} /> Verwijderen</div>
      <div
        style={{ transform: `translateX(${dx}px)`, transition: d.current?.lock === 'x' ? 'none' : 'transform .25s var(--ease)', touchAction: 'pan-y' }}
        onPointerDown={(e) => { d.current = { x: e.clientX, y: e.clientY, lock: '' } }}
        onPointerMove={(e) => {
          const s = d.current
          if (!s) return
          const ddx = e.clientX - s.x, ddy = e.clientY - s.y
          if (!s.lock && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) {
            s.lock = Math.abs(ddx) > Math.abs(ddy) ? 'x' : 'y'
            if (s.lock === 'x') (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          }
          if (s.lock === 'x') setDx(Math.min(0, ddx))
        }}
        onPointerUp={() => { const s = d.current; d.current = null; if (s?.lock === 'x' && dx < -96) { setDx(-520); setTimeout(onRemove, 200) } else setDx(0) }}
        onPointerCancel={() => { d.current = null; setDx(0) }}
      >
        {children}
      </div>
    </div>
  )
}

export function Saved() {
  const st = useStore()
  const regio = st.profiles.find((p) => p.id === st.activeProfileId)?.prefs.regio ?? ''
  const list = st.saved.map(vacancyById).filter(Boolean) as Vacancy[]
  const [picked, setPicked] = useState<string[]>([])

  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : picked.length >= 3 ? picked : [...picked, id])

  return (
    <>
      <TopBar title="Bewaard" />
      <div className="pad">
        {!st.profile.created && (
          <AccountNudge title={list.length ? 'Je bewaarde vacatures staan alleen op dit apparaat' : 'Bewaren kan ook zonder account'}>
            Vacatures bewaar je nu lokaal in je browser. Wis je browserdata of wissel je van telefoon, dan zijn ze weg. Met een account staan ze veilig en pak je op elk apparaat verder op.
          </AccountNudge>
        )}
        {list.length === 0 ? (
          <div className="empty">
            <span className="empty-emoji">🔖</span>
            <h3>Nog niets bewaard</h3>
            <p>Tik in Voor jou op het bladwijzertje, of dubbel tik op een vacature. Dan bouw je een shortlist die je rustig kunt vergelijken.</p>
            <Btn kind="yellow" to="/feed">Naar Voor jou</Btn>
          </div>
        ) : (
          <>
            <p className="muted">Je shortlist. Selecteer er 2 of 3 om ze naast elkaar te zetten.</p>
            <div className="list saved-grid">
              {list.map((v) => (
                <SwipeRemove key={v.id} onRemove={() => { actions.toggleSave(v.id); setPicked(picked.filter((x) => x !== v.id)); toast('Verwijderd uit bewaard', { label: 'Ongedaan', run: () => actions.toggleSave(v.id) }) }}>
                <article className={`vcard saved${picked.includes(v.id) ? ' picked' : ''}`}>
                  <label className="pick" aria-label={`Selecteer ${v.title}`}>
                    <input type="checkbox" checked={picked.includes(v.id)} onChange={() => toggle(v.id)} />
                    <i><Icon n="check" size={14} /></i>
                  </label>
                  <a className="vcard-link" href={`#/vacature/${v.id}`}>
                    <div className="vcard-body">
                      <p className="kicker">{v.company}</p>
                      <h3>{v.title}</h3>
                      <p className="muted">{v.city}{regio && distanceTo(v, regio) ? ` · ${distanceTo(v, regio)} km` : ''} · {hoursLabel(v)} · {salaryLabel(v)}</p>
                    </div>
                  </a>
                  <button className="icon-btn" aria-label="Verwijder" onClick={() => { actions.toggleSave(v.id); setPicked(picked.filter((x) => x !== v.id)); toast('Verwijderd uit bewaard', { label: 'Ongedaan', run: () => actions.toggleSave(v.id) }) }}>
                    <Icon n="trash" size={18} />
                  </button>
                </article>
                </SwipeRemove>
              ))}
            </div>
          </>
        )}
      </div>
      {picked.length >= 2 && (
        <div className="float-bar">
          <Btn kind="primary" onClick={() => go('/vergelijk?ids=' + picked.join(','))}>Vergelijk {picked.length} vacatures</Btn>
        </div>
      )}
    </>
  )
}

export function Compare({ route }: { route: Route }) {
  const st = useStore()
  const regio = st.profiles.find((p) => p.id === st.activeProfileId)?.prefs.regio ?? ''
  const vs = (route.q.get('ids') ?? '').split(',').map(vacancyById).filter(Boolean) as Vacancy[]
  const have = st.profile.skills.map((s) => s.toLowerCase())
  const best = {
    sal: Math.max(...vs.map((v) => v.salMax)),
    dist: Math.min(...vs.map((v) => distanceTo(v, regio) ?? 0)),
    match: Math.max(...vs.map((v) => v.skills.filter((s) => have.includes(s.toLowerCase())).length)),
  }
  const rows: [string, (v: Vacancy) => React.ReactNode, ((v: Vacancy) => boolean)?][] = [
    ['Salaris', (v) => salaryLabel(v), (v) => v.salMax === best.sal],
    ['Uren', (v) => hoursLabel(v)],
    ['Locatie', (v) => v.city],
    ['Afstand', (v) => (regio ? `${distanceTo(v, regio) ?? '–'} km` : '–'), (v) => !!regio && (distanceTo(v, regio) ?? 0) === best.dist],
    ['Sector', (v) => sectorOf(v).short],
    ['Skills die je hebt', (v) => `${v.skills.filter((s) => have.includes(s.toLowerCase())).length} van ${v.skills.length}`, (v) => best.match > 0 && v.skills.filter((s) => have.includes(s.toLowerCase())).length === best.match],
    ['Geplaatst', (v) => (v.daysAgo === 0 ? 'Vandaag' : `${v.daysAgo} d geleden`)],
  ]

  return (
    <>
      <TopBar title="Vergelijken" back="/bewaard" />
      <div className="pad">
        <div className="compare" style={{ gridTemplateColumns: `90px repeat(${vs.length}, 1fr)` }}>
          <span />
          {vs.map((v) => (
            <a key={v.id} className="cmp-head" href={`#/vacature/${v.id}`}>
              <VacancyArt v={v} />
              <b>{v.title}</b>
              <small>{v.company}</small>
            </a>
          ))}
          {rows.map(([label, f, win]) => (
            <div key={label} className="cmp-row">
              <span className="cmp-label">{label}</span>
              {vs.map((v) => <span key={v.id} className={`cmp-cell${win?.(v) ? ' win' : ''}`}>{f(v)}</span>)}
            </div>
          ))}
        </div>
        <p className="muted small-note">Groen gemarkeerd = beste score in deze vergelijking. Een vacature die te weinig betaalt haal je zo snel uit je shortlist.</p>
      </div>
    </>
  )
}
