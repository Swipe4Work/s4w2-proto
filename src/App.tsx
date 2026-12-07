import { useEffect, useRef } from 'react'
import { go, href, useRoute } from './router'
import logo from './assets/logo.svg'
import { actions, delivered, unreadCount, useNow, useStore } from './store'
import { VACANCIES, vacancyById } from './data'
import { Icon, Sheet, ToastHost, toast, useBool } from './ui'
import { Onboarding } from './screens/Onboarding'
import { Feed } from './screens/Feed'
import { Search } from './screens/Search'
import { Compare, Saved } from './screens/Saved'
import { Detail } from './screens/Detail'
import { Apply } from './screens/Apply'
import { Messages } from './screens/Messages'
import { ProfileScreen } from './screens/Profile'

const TABS = [
  { to: '/feed', icon: 'compass', label: 'Ontdek' },
  { to: '/zoeken', icon: 'search', label: 'Zoeken' },
  { to: '/bewaard', icon: 'bookmark', label: 'Bewaard' },
  { to: '/berichten', icon: 'mail', label: 'Berichten' },
  { to: '/profiel', icon: 'user', label: 'Profiel' },
]

function DemoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const st = useStore()
  const run = (fn: () => void) => () => { onClose(); fn() }
  const firstId = VACANCIES.find((v) => v.title === 'Elektromonteur')!.id
  return (
    <Sheet open={open} onClose={onClose} title="Demo-opties">
      <p className="muted">Het prototype is volledig gesimuleerd. Gebruik dit menu om snel scenario's te bekijken.</p>
      <div className="demo-list">
        <button onClick={run(() => { if (!st.onboarded) actions.completeOnboarding({ functie: 'Elektromonteur', regio: 'Groningen', afstand: 25 }, null); go('/vacature/' + firstId + '?bron=google') })}>
          <b>Binnenkomst via Google</b><small>Direct op een vacature, zonder onboarding of account</small>
        </button>
        <button onClick={run(() => go('/zoeken?functie=Elektromonteur&regio=Groningen&afstand=25&bron=ad'))}>
          <b>Binnenkomst via social ad</b><small>Zoekpagina met functie en regio al ingesteld</small>
        </button>
        <button onClick={run(() => { actions.fastForward(); toast('Alle berichten zijn nu binnen') })}>
          <b>Spoel berichten vooruit</b><small>Laat alle onderweg zijnde berichten nu binnenkomen</small>
        </button>
        <button onClick={run(() => toast(actions.employerPing() ? 'Werkgever stuurt een bericht…' : 'Solliciteer eerst op een vacature'))}>
          <b>Werkgever stuurt een los bericht</b><small>Naar je nieuwste sollicitatie</small>
        </button>
        <button className="danger" onClick={run(() => actions.reset())}>
          <b>Alles resetten</b><small>Terug naar het begin van de onboarding</small>
        </button>
      </div>
    </Sheet>
  )
}

export default function App() {
  const route = useRoute()
  const st = useStore()
  const now = useNow()
  const [demo, openDemo, closeDemo] = useBool()
  const root = route.segs[0] ?? ''

  // Toast bij binnenkomend bericht
  const total = st.apps.reduce((n, a) => n + unreadCount(a, now), 0)
  const prev = useRef(total)
  useEffect(() => {
    if (total > prev.current && !(root === 'berichten' && route.segs[1])) {
      const a = st.apps.find((x) => unreadCount(x, now) > 0)
      const last = a && delivered(a, now).filter((m) => m.from !== 'me').at(-1)
      if (a && last) toast(`Nieuw bericht: ${last.subject ?? vacancyById(a.vacancyId)?.company}`, { label: 'Open', run: () => go('/berichten/' + a.id) })
    }
    prev.current = total
  }, [total]) // eslint-disable-line react-hooks/exhaustive-deps

  // Startroute
  useEffect(() => {
    if (!root) go(st.onboarded ? '/feed' : '/onboarding', true)
    else if (!st.onboarded && !['onboarding', 'vacature', 'zoeken', 'solliciteren', 'berichten'].includes(root)) go('/onboarding', true)
  }, [root, st.onboarded])

  const bare = ['onboarding', 'vacature', 'solliciteren', ''].includes(root)
  const hideNav = bare || route.segs.length > 1 || root === 'vergelijk'

  let screen
  switch (root) {
    case 'onboarding': screen = <Onboarding />; break
    case 'feed': screen = <Feed route={route} />; break
    case 'zoeken': screen = <Search key={['functie', 'regio', 'afstand', 'bron'].map((k) => route.q.get(k)).join('|')} route={route} />; break
    case 'bewaard': screen = <Saved />; break
    case 'vergelijk': screen = <Compare route={route} />; break
    case 'vacature': screen = <Detail key={route.segs[1]} vid={route.segs[1]} route={route} />; break
    case 'solliciteren': screen = <Apply key={route.segs[1]} route={route} />; break
    case 'berichten': screen = <Messages route={route} />; break
    case 'profiel': screen = <ProfileScreen />; break
    default: screen = null
  }

  const tabsHidden = hideNav
  return (
    <div className={`app root-${root || 'home'}${tabsHidden ? ' no-tabs' : ''}`}>
      {root !== 'onboarding' && (
        <header className="site-head">
          <a className="site-logo" href={href('/feed')} aria-label="Swipe4Work, naar Ontdek"><img src={logo} alt="Swipe4Work" /></a>
          <nav aria-label="Hoofdmenu">
            {TABS.map((t) => (
              <a key={t.to} href={href(t.to)} className={root === t.to.slice(1) ? 'on' : ''}>
                {t.label}
                {t.to === '/berichten' && total > 0 && <i className="dot inline">{total}</i>}
                {t.to === '/bewaard' && st.saved.length > 0 && <i className="dot inline soft">{st.saved.length}</i>}
              </a>
            ))}
          </nav>
        </header>
      )}
      <main className="screen" key={root + (route.segs[1] ?? '')}>{screen}</main>
      {!hideNav && (
        <nav className="tabbar" aria-label="Hoofdmenu">
          {TABS.map((t) => (
            <a key={t.to} href={href(t.to)} className={root === t.to.slice(1) ? 'on' : ''}>
              <span className="tab-ico">
                <Icon n={t.icon} size={22} />
                {t.to === '/berichten' && total > 0 && <i className="dot">{total}</i>}
                {t.to === '/bewaard' && st.saved.length > 0 && <i className="dot soft">{st.saved.length}</i>}
              </span>
              {t.label}
            </a>
          ))}
        </nav>
      )}
      <button className="demo-fab" aria-label="Demo-opties" onClick={openDemo}><Icon n="gear" size={16} /> Demo</button>
      <ToastHost />
      <DemoSheet open={demo} onClose={closeDemo} />
    </div>
  )
}
