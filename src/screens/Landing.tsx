import { useEffect } from 'react'
import { CITY_NAMES, type Vacancy } from '../data'
import { BEROEPEN, MIN_INDEX, type Beroep, beroepBySlug, statsFor, vacanciesFor } from '../beroepen'
import { type Route, href } from '../router'
import { Btn, Icon, VacancyCard, TopBar } from '../ui'

export const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const landingPath = (functie: string, stad: string) => `/vacatures/${slugify(functie)}-in-${slugify(stad)}`
/** Schone, deelbare vacature-URL met leesbare slug: /vacature/v12-elektromonteur-groningen */
export const vacancyPath = (v: Vacancy) => `/vacature/${v.id}-${slugify(v.title)}-${slugify(v.city)}`
export const vacancyIdFrom = (seg: string) => seg.split('-')[0]

/** Zet titel, meta-description en robots, zoals een zoekmachine ze zou lezen. */
export function useSeo(title: string, description: string, jsonLd?: object, robots = 'index,follow') {
  useEffect(() => {
    const prev = document.title
    document.title = title
    const meta = (name: string) => {
      let m = document.querySelector<HTMLMetaElement>(`meta[name=${name}]`)
      const created = !m
      if (!m) { m = document.createElement('meta'); m.name = name; document.head.appendChild(m) }
      const old = m.content
      m.content = name === 'description' ? description : robots
      return () => { if (created) m!.remove(); else m!.content = old }
    }
    const undo = [meta('description'), meta('robots')]
    let ld: HTMLScriptElement | null = null
    if (jsonLd) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.textContent = JSON.stringify(jsonLd); document.head.appendChild(ld) }
    return () => { document.title = prev; undo.forEach((u) => u()); ld?.remove() }
  }, [title, description, robots]) // eslint-disable-line react-hooks/exhaustive-deps
}

const eur = (n: number) => '€' + n.toLocaleString('nl-NL')

/** Alle publiceerbare combinaties: dit is wat in een sitemap zou komen. */
function pages() {
  const out: { beroep: Beroep; stad: string | null; n: number }[] = []
  for (const b of BEROEPEN) {
    out.push({ beroep: b, stad: null, n: vacanciesFor(b, null).length })
    for (const c of CITY_NAMES) out.push({ beroep: b, stad: c, n: vacanciesFor(b, c).length })
  }
  return out
}

/** Overzicht van alle landingspagina's, met welke wel en niet naar Google gaan. */
export function LandingIndex() {
  useSeo('Vacatures per beroep en plaats | Swipe4Work', 'Alle vacatures per beroep en plaats.')
  const all = pages()
  const live = all.filter((p) => p.n >= MIN_INDEX)
  return (
    <>
      <TopBar title="Vacatures" back="/zoeken" />
      <div className="landing">
        <nav className="crumbs"><a href={href('/feed')}>Swipe4Work</a> › <span>Vacatures</span></nav>
        <h1>Vacatures per beroep</h1>
        <p className="lead-sm">Kies een beroep en plaats. Dit overzicht laat ook zien welke pagina's genoeg vacatures hebben om gepubliceerd te worden voor Google (vanaf {MIN_INDEX}) en welke nog niet.</p>
        <p className="kicker"><Icon n="spark" size={14} /> {live.length} van {all.length} pagina's gepubliceerd (indexeerbaar)</p>
        {BEROEPEN.map((b) => {
          const mine = all.filter((p) => p.beroep === b)
          const total = mine[0].n
          return (
            <section key={b.slug} className="related">
              <h2><a href={href(`/vacatures/${b.slug}`)}>{b.naam}</a> <small className="muted">· {total} vacatures</small></h2>
              <div className="chips">
                {mine.slice(1).map((p) => p.n >= MIN_INDEX
                  ? <a key={p.stad} className="chip" href={href(landingPath(b.naam, p.stad!))}>{p.stad} <b>{p.n}</b></a>
                  : <span key={p.stad} className="chip static thin" title="Te weinig vacatures: noindex">{p.stad} {p.n}</span>)}
              </div>
            </section>
          )
        })}
        <p className="muted small-note">Grijs = minder dan {MIN_INDEX} vacatures: de pagina bestaat, maar staat op noindex en zit niet in de sitemap.</p>
      </div>
    </>
  )
}

/** Landingspagina: "Elektromonteur vacatures in Groningen". Toont direct de resultaten, zonder filters of account. */
export function Landing({ route }: { route: Route }) {
  const slug = route.segs[1] ?? ''
  if (!slug) return <LandingIndex />
  const onlyCity = slug.startsWith('vacatures-in-') ? CITY_NAMES.find((c) => slugify(c) === slug.slice(13)) ?? null : null
  const [bs, ss = ''] = slug.split('-in-')
  const beroep = onlyCity ? null : beroepBySlug(bs) ?? null
  const stad = onlyCity ?? CITY_NAMES.find((c) => slugify(c) === ss) ?? null
  const naam = beroep?.naam ?? (onlyCity ? 'Alle' : bs.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()))
  const label = beroep ? naam : onlyCity ? 'Vacatures' : naam

  const exact = vacanciesFor(beroep, stad, 25)
  const thin = exact.length < MIN_INDEX
  // Te weinig? Dan vullen we aan met een grotere regio, en publiceren we de pagina niet voor Google.
  const list = thin && stad ? vacanciesFor(beroep, stad, 50) : exact
  const widened = thin && stad && list.length > exact.length
  const stats = statsFor(vacanciesFor(beroep, null))

  const h1 = onlyCity ? `Vacatures in ${stad}` : `${label} vacatures${stad ? ' in ' + stad : ''}`
  const title = `${h1} | Swipe4Work`
  const desc = `${exact.length} ${beroep ? beroep.naam.toLowerCase() : ''} vacatures${stad ? ' in en rond ' + stad : ''}. Solliciteer zonder cv of motivatiebrief; de werkgever reageert snel.`.replace('  ', ' ')
  useSeo(title, desc, {
    '@context': 'https://schema.org', '@type': 'ItemList', name: title,
    itemListElement: list.slice(0, 10).map((v: Vacancy, i: number) => ({ '@type': 'ListItem', position: i + 1, url: href(vacancyPath(v)), name: `${v.title} bij ${v.company}` })),
  }, thin ? 'noindex,follow' : 'index,follow')

  const filterQ = `functie=${encodeURIComponent(beroep?.naam ?? '')}&regio=${encodeURIComponent(stad ?? '')}&afstand=${stad ? 25 : 999}`
  const others = CITY_NAMES.filter((c) => c !== stad && beroep && vacanciesFor(beroep, c).length >= MIN_INDEX).slice(0, 8)
  const related = BEROEPEN.filter((b) => b !== beroep && vacanciesFor(b, stad).length >= MIN_INDEX).slice(0, 6)

  return (
    <>
      <TopBar title={label} back="/vacatures" />
      <div className="landing">
        <nav className="crumbs" aria-label="Kruimelpad"><a href={href('/feed')}>Swipe4Work</a> › <a href={href('/vacatures')}>Vacatures</a>{beroep && <> › <a href={href(`/vacatures/${beroep.slug}`)}>{beroep.naam}</a></>} › <span>{stad ?? label}</span></nav>
        <div className={`seo-chip ${thin ? 'thin' : 'live'}`}><Icon n={thin ? 'eye' : 'check'} size={13} /> {thin ? `Prototype: noindex, slechts ${exact.length} vacatures (minimaal ${MIN_INDEX})` : `Prototype: wordt gepubliceerd voor Google, ${exact.length} vacatures`}</div>
        <h1>{h1}</h1>
        <p className="lead-sm">
          {list.length === 0 ? 'Er zijn op dit moment geen vacatures die hierbij passen.'
            : widened ? `Er zijn weinig ${beroep?.naam.toLowerCase()} vacatures in ${stad} zelf (${exact.length}). Daarom tonen we ook die tot 50 km eromheen: ${list.length} in totaal.`
            : `${list.length} actuele ${list.length === 1 ? 'vacature' : 'vacatures'}${beroep ? ' voor ' + beroep.naam.toLowerCase() : ''}${stad ? ` in en rond ${stad}` : ''}. Solliciteren is simpel: geen cv of motivatiebrief, alleen een paar korte vragen.`}
        </p>
        <div className="landing-cta">
          <Btn kind="yellow" to={`/zoeken?${filterQ}`}>Verfijn met filters</Btn>
          <a className="link" href={href('/zoeken')}>Zoek op iets anders</a>
        </div>
        <div className="list">{list.slice(0, 20).map((v) => <VacancyCard key={v.id} v={v} regio={stad ?? undefined} compact />)}</div>
        {list.length > 20 && <div className="landing-cta"><Btn kind="ghost" to={`/zoeken?${filterQ}`}>Alle {list.length} vacatures</Btn></div>}

        {beroep && (
          <section className="beroep-info">
            <h2>Werken als {beroep.naam.toLowerCase()}</h2>
            <p>{beroep.werk}</p>
            <dl className="facts">
              {stats && <div><dt>Salaris in onze vacatures</dt><dd>{eur(stats.salMin)} – {eur(stats.salMax)} per maand (mediaan van {vacanciesFor(beroep, null).length} vacatures)</dd></div>}
              <div><dt>Opleiding</dt><dd>{beroep.opleiding}</dd></div>
              {stats && <div><dt>Veelgevraagde skills</dt><dd>{stats.skills.join(', ')}</dd></div>}
            </dl>
            <p className="muted small-note">Tip: {beroep.tip}</p>
          </section>
        )}

        {others.length > 0 && beroep && (
          <section className="related">
            <h2>{beroep.naam} in andere plaatsen</h2>
            <div className="chips">{others.map((c) => <a key={c} className="chip" href={href(landingPath(beroep.naam, c))}>{beroep.naam} in {c}</a>)}</div>
          </section>
        )}
        {related.length > 0 && (
          <section className="related">
            <h2>Meer vacatures{stad ? ' in ' + stad : ''}</h2>
            <div className="chips">{related.map((b) => <a key={b.slug} className="chip" href={href(stad ? landingPath(b.naam, stad) : `/vacatures/${b.slug}`)}>{b.naam}{stad ? ` in ${stad}` : ''}</a>)}</div>
          </section>
        )}
      </div>
    </>
  )
}
