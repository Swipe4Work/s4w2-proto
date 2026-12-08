import { useEffect, useRef, useState } from 'react'
import { go, href, useRoute } from './router'
import logo from './assets/logo.svg'
import { actions, delivered, unreadCount, useNow, useStore } from './store'
import { VACANCIES, vacancyById } from './data'
import { Icon, Sheet, ToastHost, toast, useBool } from './ui'
import { Welcome } from './screens/Onboarding'
import { Feed } from './screens/ForYou'
import { Search } from './screens/Search'
import { Compare, Saved } from './screens/Saved'
import { Detail } from './screens/Detail'
import { Apply } from './screens/Apply'
import { Messages } from './screens/Messages'
import { Bell } from './screens/Notifications'
import { Landing, vacancyIdFrom } from './screens/Landing'
import { ProfileScreen } from './screens/Profile'
import { AccountModal } from './screens/ProfileBuilder'

const TABS = [
  { to: '/feed', icon: 'spark', label: 'Voor jou' },
  { to: '/zoeken', icon: 'search', label: 'Zoeken' },
  { to: '/bewaard', icon: 'bookmark', label: 'Bewaard' },
  { to: '/berichten', icon: 'mail', label: 'Berichten' },
  { to: '/profiel', icon: 'user', label: 'Profiel' },
]

function DemoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const run = (fn: () => void) => () => { onClose(); fn() }
  const firstId = VACANCIES.find((v) => v.title === 'Elektromonteur')!.id
  return (
    <Sheet open={open} onClose={onClose} title="Demo-opties">
      <p className="muted">Het prototype is volledig gesimuleerd. Gebruik dit menu om snel scenario's te bekijken.</p>
      <div className="demo-list">
        <button onClick={run(() => go('/vacature/' + firstId + '?bron=google'))}>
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
        <button onClick={run(() => { actions.logout(); toast('Je bent uitgelogd') })}>
          <b>Uitloggen</b><small>Terug naar de situatie zonder account</small>
        </button>
        <button onClick={run(() => actions.showWelcome())}>
          <b>Zoekprofielen laten voorstellen</b><small>Cv uploaden; staat niet meer automatisch in beeld</small>
        </button>
        <button onClick={run(() => { actions.resetSeen(); go('/feed') })}>
          <b>Alles in Voor jou weer nieuw</b><small>Wis welke vacatures je al gezien hebt</small>
        </button>
        <button className="danger" onClick={run(() => actions.reset())}>
          <b>Alles resetten</b><small>Wis alle demo-data en begin opnieuw</small>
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
  const [auth, setAuth] = useState<'login' | 'register' | null>(null)
  const root = route.segs[0] ?? ''

  // Toast bij binnenkomend bericht
  const total = st.apps.reduce((n, a) => n + unreadCount(a, now), 0)
  const prev = useRef(total)
  useEffect(() => {
    if (total > prev.current && !(root === 'berichten' && route.segs[1])) {
      const a = st.apps.find((x) => unreadCount(x, now) > 0)
      const last = a && delivered(a, now).filter((m) => m.from !== 'me').at(-1)
      if (a && last) toast(`Nieuw: ${last.subject ?? vacancyById(a.vacancyId)?.company}`, { label: 'Open', run: () => go('/berichten/' + a.id) })
    }
    prev.current = total
  }, [total]) // eslint-disable-line react-hooks/exhaustive-deps

  // Startroute: direct de app in
  useEffect(() => {
    if (!root) go(st.profiles.length ? '/feed' : '/zoeken', true)
  }, [root]) // eslint-disable-line react-hooks/exhaustive-deps

  const bare = ['vacature', 'solliciteren', ''].includes(root)
  const hideNav = bare || route.segs.length > 1 || root === 'vergelijk'

  let screen
  switch (root) {
    case 'feed': screen = <Feed route={route} />; break
    case 'zoeken': screen = <Search key={['functie', 'regio', 'afstand', 'bron', 'profiel'].map((k) => route.q.get(k)).join('|')} route={route} />; break
    case 'bewaard': screen = <Saved />; break
    case 'vergelijk': screen = <Compare route={route} />; break
    case 'vacature': screen = <Detail key={route.segs[1]} vid={vacancyIdFrom(route.segs[1])} route={route} />; break
    case 'vacatures': screen = <Landing key={route.segs[1]} route={route} />; break
    case 'solliciteren': screen = <Apply key={route.segs[1]} route={route} />; break
    case 'berichten': screen = <Messages route={route} />; break
    case 'profiel': screen = <ProfileScreen route={route} />; break
    default: screen = null
  }

  const tabsHidden = hideNav
  return (
    <div className={`app root-${root || 'home'}${tabsHidden ? ' no-tabs' : ''}`}>
      {(
        <header className="site-head">
          <a className="site-logo" href={href('/feed')} aria-label="Swipe4Work, naar Voor jou"><img src={logo} alt="Swipe4Work" /></a>
          <nav aria-label="Hoofdmenu">
            {TABS.map((t) => (
              <a key={t.to} href={href(t.to)} className={root === t.to.slice(1) ? 'on' : ''}>
                {t.label}
                {t.to === '/berichten' && total > 0 && <i className="dot inline">{total}</i>}
                {t.to === '/bewaard' && st.saved.length > 0 && <i className="dot inline soft">{st.saved.length}</i>}
              </a>
            ))}
          </nav>
          <div className="head-account">
            <Bell className="bell-head" />
            {st.profile.created ? (
              <a href={href('/profiel')} className="who" title="Mijn account"><span className="avatar">{st.profile.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>{st.profile.name.split(' ')[0]}</a>
            ) : (
              <>
                <button className="head-link" onClick={() => setAuth('login')}>Inloggen</button>
                <button className="head-cta" onClick={() => setAuth('register')}>Account maken</button>
              </>
            )}
          </div>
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
      <Bell className="bell-fab" />
      <button className="demo-fab" aria-label="Demo-opties" onClick={openDemo}><Icon n="gear" size={16} /> Demo</button>
      {st.welcomeOpen && <Welcome />}
      <AccountModal open={!!auth} start={auth ?? 'register'} onClose={() => setAuth(null)} onDone={() => toast('Welkom bij Swipe4Work')} title={auth === 'login' ? 'Inloggen' : 'Maak je account aan'} />
      <ToastHost />
      <DemoSheet open={demo} onClose={closeDemo} />
    </div>
  )
}
