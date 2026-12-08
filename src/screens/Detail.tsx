import { describe, salaryLabel, sectorOf, vacancyById } from '../data'
import { useEffect } from 'react'
import { type Route, back, go, href } from '../router'
import { actions, useStore } from '../store'
import { Btn, Icon, Meta, SwipeToConfirm, VacancyArt, toast } from '../ui'
import { matchBeroep } from '../beroepen'
import { landingPath, useSeo, vacancyPath } from './Landing'

export function Detail({ vid, route, embedded }: { vid: string; route: Route; embedded?: boolean }) {
  const st = useStore()
  const v = vacancyById(vid)
  useSeo(
    v && !embedded ? `${v.title} bij ${v.company} in ${v.city} | Swipe4Work` : 'Swipe4Work',
    v ? `${v.title} bij ${v.company} in ${v.city}. ${v.hMin}–${v.hMax} uur, ${salaryLabel(v)} per maand. Solliciteer zonder cv of motivatiebrief.` : '',
    v && !embedded ? { '@context': 'https://schema.org', '@type': 'JobPosting', title: v.title, description: describe(v).intro, datePosted: new Date(Date.now() - v.daysAgo * 864e5).toISOString().slice(0, 10), employmentType: v.contract, hiringOrganization: { '@type': 'Organization', name: v.company }, jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: v.city, addressCountry: 'NL' } }, baseSalary: { '@type': 'MonetaryAmount', currency: 'EUR', value: { '@type': 'QuantitativeValue', minValue: v.salMin, maxValue: v.salMax, unitText: 'MONTH' } } } : undefined,
  )
  useEffect(() => { if (embedded) document.querySelector('.drawer-scroll')?.scrollTo(0, 0) }, [vid, embedded])
  if (!v) return <div className="pad"><p>Vacature niet gevonden.</p><Btn to="/feed">Terug</Btn></div>

  const d = describe(v)
  const s = sectorOf(v)
  const saved = st.saved.includes(v.id)
  const app = st.apps.find((a) => a.vacancyId === v.id)
  const have = st.profile.skills.map((x) => x.toLowerCase())
  const regio = st.profiles.find((p) => p.id === st.activeProfileId)?.prefs.regio ?? ''
  const fromGoogle = route.q.get('bron') === 'google'

  async function share() {
    const url = window.location.href.split('#')[0] + '#' + vacancyPath(v!)
    const text = `Dit lijkt me iets voor jou: ${v!.title} bij ${v!.company} in ${v!.city}`
    if (navigator.share) {
      try { await navigator.share({ title: v!.title, text, url }) } catch { /* geannuleerd */ }
    } else {
      window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank')
    }
  }

  return (
    <div className={`detail${embedded ? ' embedded' : ''}`}>
      {!embedded && (
        <div className="detail-top">
          <button className="icon-btn on-art" aria-label="Terug" onClick={() => back(st.onboarded ? '/feed' : '/')}><Icon n="back" /></button>
        </div>
      )}
      <VacancyArt v={v} tall />
      <div className="pad detail-body">
        {!embedded && <nav className="crumbs" aria-label="Kruimelpad"><a href={href('/vacatures')}>Vacatures</a> › <a href={href(landingPath(matchBeroep(v)?.naam ?? v.title, v.city))}>{matchBeroep(v)?.naam ?? v.title} in {v.city}</a> › <span>{v.company}</span></nav>}
        {fromGoogle && (
          <div className="banner">
            <Icon n="spark" size={16} />
            <span>Je kwam via Google op deze vacature. Solliciteren kan direct, een account maak je pas daarna.</span>
          </div>
        )}
        <p className="kicker">{v.company}<span className="verified" title="Bedrijf is door Swipe4Work gecontroleerd"><Icon n="check" size={11} /> Geverifieerde werkgever</span></p>
        <h1>{v.title}</h1>
        <Meta v={v} regio={regio} />

        <p className="lead-sm">{d.intro}</p>

        <h3>Wat ga je doen?</h3>
        <ul className="bullets">{d.tasks.map((t) => <li key={t}>{t}</li>)}</ul>

        <h3>Skills die {v.company} zoekt</h3>
        <div className="chips">
          {v.skills.map((sk) => {
            const ok = have.includes(sk.toLowerCase())
            return <span key={sk} className={`chip static${ok ? ' ok' : ''}`}>{ok && <Icon n="check" size={12} />} {sk}</span>
          })}
        </div>
        <p className="muted small-note">Voldoe je niet aan alles? Solliciteer toch. Wij helpen je straks om je skills aan te vullen.</p>

        <h3>Wat vragen we?</h3>
        <ul className="bullets">{d.wanted.map((t) => <li key={t}>{t}</li>)}</ul>
        <h3>Wat bieden we?</h3>
        <ul className="bullets">{d.offer.map((t) => <li key={t}>{t}</li>)}</ul>

        <a className="more-link" href={href(landingPath(matchBeroep(v)?.naam ?? v.title, regio || v.city))}>
          <Icon n="search" size={18} />
          <span>Zoek meer vacatures voor <b>{v.title.toLowerCase()}</b> in <b>{regio || v.city}</b></span>
          <Icon n="arrow" size={16} />
        </a>

        {!st.onboarded && (
          <div className="card nudge-app">
            <h3>Liever in de app?</h3>
            <p className="muted">Installeer Swipe4Work voor meldingen bij nieuwe vacatures en een sneller sollicitatieproces. <i>(Demo: dit opent niets.)</i></p>
          </div>
        )}
        <h3>Kerngegevens</h3>
        <dl className="facts">
          <div><dt>Bedrijfsgrootte</dt><dd>{v.size} medewerkers</dd></div>
          <div><dt>Dienstverband</dt><dd>{v.contract}</dd></div>
          <div><dt>Niveau</dt><dd>{v.level}</dd></div>
          <div><dt>Ervaring</dt><dd>{v.exp}</dd></div>
          <div><dt>Werkplek</dt><dd>{v.remote}</dd></div>
        </dl>
        <div className="block-row">
          <button className="link" onClick={() => { actions.blockCompany(v.company); toast(`${v.company} geblokkeerd`, { label: 'Ongedaan', run: () => actions.unblock('companies', v.company) }) }}>Nooit meer vacatures van {v.company}</button>
          <button className="link" onClick={() => { actions.blockFunctie(v.title.toLowerCase()); toast(`“${v.title}” geblokkeerd`, { label: 'Ongedaan', run: () => actions.unblock('functies', v.title.toLowerCase()) }) }}>Deze functie nooit meer tonen</button>
        </div>
        <p className="muted small-note">Vacature voor {s.name.toLowerCase()} · {v.daysAgo === 0 ? 'vandaag geplaatst' : `${v.daysAgo} dagen geleden geplaatst`}</p>
      </div>

      <div className="cta-bar">
        <button className={`icon-btn big${saved ? ' on' : ''}`} aria-label={saved ? 'Verwijder uit bewaard' : 'Bewaar'} onClick={() => { actions.toggleSave(v.id); toast(saved ? 'Verwijderd uit bewaard' : 'Bewaard') }}>
          <Icon n="bookmark" fill={saved} />
        </button>
        <button className="icon-btn big" aria-label="Delen" onClick={share}><Icon n="share" /></button>
        {app ? <Btn full kind="ghost" to={`/berichten/${app.id}`}>Gesolliciteerd · bekijk status</Btn> : <SwipeToConfirm label="Swipe om te solliciteren" onDone={() => go('/solliciteren/' + v.id)} />}
      </div>
    </div>
  )
}

export function DetailDrawer({ vid, ids, route, onNav, onClose }: { vid: string; ids: string[]; route: Route; onNav: (id: string) => void; onClose: () => void }) {
  const i = ids.indexOf(vid)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' && ids[i + 1]) onNav(ids[i + 1])
      if (e.key === 'ArrowLeft' && i > 0) onNav(ids[i - 1])
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [i, ids, onNav, onClose])
  return (
    <div className="drawer-wrap" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Vacature">
        <div className="drawer-bar">
          <button className="icon-btn" aria-label="Sluiten" onClick={onClose}><Icon n="x" /></button>
          <a className="link" href={href(vacancyPath(vacancyById(vid)!))}>Open als aparte pagina</a>
          {i >= 0 && (
            <div className="drawer-nav">
              <span className="muted">{i + 1} van {ids.length}</span>
              <button className="icon-btn" aria-label="Vorige vacature" disabled={i === 0} onClick={() => onNav(ids[i - 1])}><Icon n="back" /></button>
              <button className="icon-btn flip" aria-label="Volgende vacature" disabled={i === ids.length - 1} onClick={() => onNav(ids[i + 1])}><Icon n="back" /></button>
            </div>
          )}
        </div>
        <div className="drawer-scroll"><Detail key={vid} vid={vid} route={route} embedded /></div>
      </aside>
    </div>
  )
}
