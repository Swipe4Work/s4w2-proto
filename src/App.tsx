import { useEffect, useRef, useState } from 'react'
import { go, href, useRoute } from './router'
import logo from './assets/logo.svg'
import { actions, isNews, needsAction, isClosed, useNow, useStore } from './store'
import { VACANCIES, vacancyById } from './data'
import { Icon, Sheet, ToastHost, toast, useBool } from './ui'
import { Welcome } from './screens/Onboarding'
import { Feed } from './screens/ForYou'
import { Search } from './screens/Search'
import { Compare, Saved } from './screens/Saved'
import { Detail } from './screens/Detail'
import { Applications } from './screens/Applications'
import { AuthHost } from './auth'
import { Bell } from './screens/Notifications'
import { Landing, vacancyIdFrom } from './screens/Landing'
import { ProfileScreen } from './screens/Profile'
import { AccountModal } from './screens/ProfileBuilder'

const TABS = [
  { to: '/feed', icon: 'spark', label: 'Voor jou' },
  { to: '/zoeken', icon: 'search', label: 'Zoeken' },
  { to: '/bewaard', icon: 'bookmark', label: 'Bewaard' },
  { to: '/sollicitaties', icon: 'briefcase', label: 'Sollicitaties' },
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
        <button onClick={run(() => toast(actions.simulate('prepare') ? 'Voorbereiding afgerond: de sollicitatie is verzonden' : 'Geen sollicitatie in voorbereiding'))}>
          <b>Voorbereiding direct afronden</b><small>Cv, vragen en skills worden voor je ingevuld</small>
        </button>
        <button onClick={run(() => toast(actions.simulate('interest') ? 'Werkgever toont interesse' : 'Rond eerst een sollicitatie af'))}>
          <b>Werkgever toont interesse</b><small>Naar je nieuwste verzonden sollicitatie</small>
        </button>
        <button onClick={run(() => toast(actions.simulate('interview') ? 'Gesprek gepland' : 'Rond eerst een sollicitatie af'))}>
          <b>Gesprek plannen</b><small>Zet de sollicitatie in de gespreksfase</small>
        </button>
        <button onClick={run(() => toast(actions.simulate('reject') ? 'Werkgever wijst af' : 'Rond eerst een sollicitatie af'))}>
          <b>Werkgever wijst af</b><small>Met een reden, vóór een gesprek</small>
        </button>
        <button onClick={run(() => toast(actions.simulate('rejectAfter') ? 'Afgewezen na gesprek' : 'Rond eerst een sollicitatie af'))}>
          <b>Afwijzing na gesprek</b><small>De sollicitatie wordt afgesloten</small>
        </button>
        <button onClick={run(() => toast(actions.simulate('hire') ? 'Aangenomen!' : 'Rond eerst een sollicitatie af'))}>
          <b>Aangenomen</b><small>De sollicitatie is afgerond</small>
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

  // Badge: sollicitaties waar iets te doen of nieuw is; toast bij nieuws
  const total = st.apps.filter((a) => !isClosed(a) ? needsAction(a, now) || isNews(a, now) : isNews(a, now)).length
  const news = st.apps.filter((a) => isNews(a, now))
  const prev = useRef(news.length)
  useEffect(() => {
    if (news.length > prev.current && !(root === 'sollicitaties' && route.segs[1])) {
      const a = news[0]
      const v = vacancyById(a.vacancyId)
      if (a && v) toast(`Nieuws over ${v.title} bij ${v.company}`, { label: 'Open', run: () => go('/sollicitaties/' + a.id) })
    }
    prev.current = news.length
  }, [news.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // Startroute: direct de app in
  useEffect(() => {
    if (!root) go(st.profiles.length ? '/feed' : '/zoeken', true)
  }, [root]) // eslint-disable-line react-hooks/exhaustive-deps

  const bare = ['vacature', ''].includes(root)
  const hideNav = bare || route.segs.length > 1 || root === 'vergelijk'

  let screen
  switch (root) {
    case 'feed': screen = <Feed route={route} />; break
    case 'zoeken': screen = <Search key={['functie', 'regio', 'afstand', 'bron', 'profiel'].map((k) => route.q.get(k)).join('|')} route={route} />; break
    case 'bewaard': screen = <Saved />; break
    case 'vergelijk': screen = <Compare route={route} />; break
    case 'vacature': screen = <Detail key={route.segs[1]} vid={vacancyIdFrom(route.segs[1])} route={route} />; break
    case 'vacatures': screen = <Landing key={route.segs[1]} route={route} />; break
    case 'sollicitaties': screen = <Applications route={route} />; break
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
                {t.to === '/sollicitaties' && total > 0 && <i className="dot inline">{total}</i>}
                {t.to === '/bewaard' && st.saved.length > 0 && <i className="dot inline soft">{st.saved.length}</i>}
              </a>
            ))}
          </nav>
          <div className="head-account">
            <Bell className="bell-head" />
            {st.profile.created ? (
              <a href={href('/profiel')} className="who" title="Mijn account"><span className="avatar">{st.profile.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>{st.profile.name.split(' ')[0] || 'Account'}</a>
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
                {t.to === '/sollicitaties' && total > 0 && <i className="dot">{total}</i>}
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
      <AuthHost />
      <ToastHost />
      <DemoSheet open={demo} onClose={closeDemo} />
    </div>
  )
}
