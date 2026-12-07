import { useState } from 'react'
import { type Vacancy, distanceTo, hoursLabel, salaryLabel, sectorOf, vacancyById } from '../data'
import { type Route, go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, TopBar, VacancyArt, toast } from '../ui'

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
        {list.length === 0 ? (
          <div className="empty">
            <span className="empty-emoji">🔖</span>
            <h3>Nog niets bewaard</h3>
            <p>Swipe in de feed een vacature naar rechts. Dan bouw je een shortlist die je rustig kunt vergelijken.</p>
            <Btn kind="yellow" to="/feed">Naar de feed</Btn>
          </div>
        ) : (
          <>
            <p className="muted">Je shortlist. Selecteer er 2 of 3 om ze naast elkaar te zetten.</p>
            <div className="list saved-grid">
              {list.map((v) => (
                <article key={v.id} className={`vcard saved${picked.includes(v.id) ? ' picked' : ''}`}>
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
