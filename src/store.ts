import { useEffect, useState, useSyncExternalStore } from 'react'
import { type Blocklist, type Filters, type Question, SLOTS, autoName, screeningFor, setBlocklist, vacancyById, withDefaults } from './data'

export type SearchProfile = { id: string; name: string; prefs: Filters; notify: boolean; scout: boolean }
export type Job = { id: string; functie: string; bedrijf: string; plaats: string; van: string; tot: string; omschrijving: string }
export type Edu = { id: string; opleiding: string; instelling: string; van: string; tot: string; diploma: boolean }
export type Taal = { taal: string; niveau: string }
export type Cv = {
  file: string; name: string; email: string; functie: string; regio: string; skills: string[]; ervaring: string[]; woonplaats: string; huidigeBaan: string; opleiding: string; eerder: string
  telefoon?: string; samenvatting?: string; werk?: Omit<Job, 'id'>[]; opleidingen?: Omit<Edu, 'id'>[]; talen?: Taal[]; cursussen?: string[]; rijbewijs?: string
}
export type Profile = {
  created: boolean
  name: string
  email: string
  skills: string[]
  cv: Cv | null
  headline: string
  summary: string
  phone: string
  city: string
  rijbewijs: string
  werk: Job[]
  opleidingen: Edu[]
  talen: Taal[]
  cursussen: string[]
}

export const DEMO_CV: Cv = {
  file: 'cv-sam-jansen.pdf',
  name: 'Sam Jansen',
  email: 'sam.jansen@example.nl',
  telefoon: '06 12 34 56 78',
  functie: 'Marketing medewerker',
  regio: 'Groningen',
  woonplaats: 'Groningen',
  huidigeBaan: 'Marketing medewerker bij Studio Noord',
  opleiding: 'HBO Communicatie',
  eerder: 'Stagiair communicatie bij Gemeente Haren',
  skills: ['Social media', 'Copywriting', 'Canva', 'SEO', 'Google Analytics', 'Mailchimp'],
  ervaring: ['Marketing medewerker · Studio Noord (2021–nu)', 'Stagiair communicatie · Gemeente Haren (2020)'],
  samenvatting: 'Creatieve marketeer met ruim drie jaar ervaring bij een klein bureau in het Noorden. Ik bedenk campagnes, schrijf teksten die gelezen worden en meet wat werkt. Op zoek naar een team waar ik mag groeien richting merkstrategie.',
  werk: [
    { functie: 'Marketing medewerker', bedrijf: 'Studio Noord', plaats: 'Groningen', van: '2021', tot: 'nu', omschrijving: 'Social media en e-mailcampagnes voor 12 klanten, wekelijkse rapportage in Google Analytics en het onderhouden van de contentkalender.' },
    { functie: 'Marketing stagiair', bedrijf: 'Pixelboer', plaats: 'Groningen', van: '2020', tot: '2021', omschrijving: 'Meegewerkt aan de lancering van een webshop en teksten geschreven voor landingspagina’s.' },
    { functie: 'Stagiair communicatie', bedrijf: 'Gemeente Haren', plaats: 'Haren', van: '2019', tot: '2020', omschrijving: 'Nieuwsbrieven, persberichten en de gemeentelijke socialmediakanalen.' },
    { functie: 'Medewerker bediening', bedrijf: 'Koffiehuis De Bonenbak', plaats: 'Groningen', van: '2017', tot: '2020', omschrijving: 'Bijbaan naast mijn studie, in het weekend en tijdens vakanties.' },
  ],
  opleidingen: [
    { opleiding: 'HBO Communicatie', instelling: 'Hanzehogeschool Groningen', van: '2016', tot: '2020', diploma: true },
    { opleiding: 'Havo, profiel Cultuur & Maatschappij', instelling: 'Werkman College', van: '2011', tot: '2016', diploma: true },
  ],
  talen: [{ taal: 'Nederlands', niveau: 'Moedertaal' }, { taal: 'Engels', niveau: 'Vloeiend' }, { taal: 'Duits', niveau: 'Basis' }],
  cursussen: ['Google Analytics 4 (certificaat, 2022)', 'Copywriting voor het web (2021)'],
  rijbewijs: 'B',
}

export type Msg = {
  id: string
  from: 'employer' | 'system' | 'me'
  who: string
  at: number // moment van aflevering; in de toekomst = nog onderweg
  subject?: string
  body: string
  kind: 'text' | 'screening' | 'skills' | 'invite'
  questions?: Question[]
  answers?: Record<string, string>
  missing?: string[]
  slots?: string[]
  chosen?: string
  done?: boolean
  read?: boolean
}

export type Application = {
  id: string
  vacancyId: string
  createdAt: number
  screeningDone: boolean
  skillsDone: boolean
  thread: Msg[]
}

export type State = {
  onboarded: boolean
  profiles: SearchProfile[]
  activeProfileId: string
  profile: Profile
  saved: string[]
  apps: Application[]
  hintSeen: boolean
  /** Alleen op verzoek: het cv-venster waarmee zoekprofielen worden voorgesteld. Wordt niet bewaard. */
  welcomeOpen: boolean
  /** Vacatures die je in 'Voor jou' al hebt gezien. */
  seen: string[]
  /** Tijdelijke (nog niet opgeslagen) filters per zoekprofiel; sleutel '__search' is de zoekpagina. */
  drafts: Record<string, Filters>
  blocked: Blocklist
}

const KEY = 's4w2-proto-v2'

const emptyProfile = (): Profile => ({ created: false, name: '', email: '', skills: [], cv: null, headline: '', summary: '', phone: '', city: '', rijbewijs: '', werk: [], opleidingen: [], talen: [], cursussen: [] })
const initial = (): State => ({
  onboarded: true,
  profiles: [],
  activeProfileId: '',
  profile: emptyProfile(),
  saved: [],
  apps: [],
  hintSeen: false,
  welcomeOpen: false,
  seen: [],
  drafts: {},
  blocked: { companies: [], functies: [] },
})

/** Vult lege profielvelden vanuit een ingelezen cv; wat de gebruiker al heeft ingevuld blijft staan. */
export function fillFromCv(p: Profile, cv: Cv): Profile {
  const jid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  return {
    ...p,
    cv,
    name: p.name || cv.name,
    email: p.email || cv.email,
    skills: [...new Set([...p.skills, ...cv.skills])],
    headline: p.headline || cv.huidigeBaan,
    summary: p.summary || cv.samenvatting || '',
    phone: p.phone || cv.telefoon || '',
    city: p.city || cv.woonplaats,
    rijbewijs: p.rijbewijs || cv.rijbewijs || '',
    werk: p.werk.length ? p.werk : (cv.werk ?? []).map((w) => ({ ...w, id: jid() })),
    opleidingen: p.opleidingen.length ? p.opleidingen : (cv.opleidingen ?? []).map((o) => ({ ...o, id: jid() })),
    talen: p.talen.length ? p.talen : cv.talen ?? [],
    cursussen: p.cursussen.length ? p.cursussen : cv.cursussen ?? [],
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      const merged: State = { ...initial(), ...parsed }
      merged.welcomeOpen = false
      merged.profile = { ...emptyProfile(), ...parsed.profile }
      if (merged.profile.cv && !merged.profile.werk.length) merged.profile = fillFromCv(merged.profile, merged.profile.cv.file === DEMO_CV.file ? DEMO_CV : merged.profile.cv)
      // het oude standaardprofiel "Alle vacatures" bestaat niet meer
      merged.profiles = merged.profiles.filter((p) => p.id !== 'default')
      if (!merged.profiles.some((p) => p.id === merged.activeProfileId)) merged.activeProfileId = merged.profiles[0]?.id ?? ''
      merged.onboarded = true
      merged.drafts = {}
      // oude filters (sector, minSalary, ...) opschonen en aanvullen
      merged.profiles = merged.profiles.map((p) => ({ ...p, prefs: withDefaults(p.prefs) }))
      return merged
    }
  } catch {
    /* negeren */
  }
  return initial()
}

let state: State = load()
setBlocklist(state.blocked)
const listeners = new Set<() => void>()
function set(next: State) {
  state = next
  setBlocklist(next.blocked)
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, drafts: {} }))
  } catch {
    /* negeren */
  }
  listeners.forEach((l) => l())
}
const update = (fn: (s: State) => State) => set(fn(state))

export function useStore(): State {
  return useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), () => state)
}

/** Tikt elke seconde zodat berichten "binnenkomen" op hun aflevermoment. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

let uid = 0
const id = () => Date.now().toString(36) + (uid++).toString(36)

// Afgeleide data -----------------------------------------------------------

export const delivered = (a: Application, now: number) => a.thread.filter((m) => m.at <= now).sort((x, y) => x.at - y.at)
export const needsAction = (a: Application, now: number) => delivered(a, now).some((m) => !m.done && (m.kind === 'screening' || m.kind === 'skills' || m.kind === 'invite') && m.from !== 'me')
export const unreadCount = (a: Application, now: number) => delivered(a, now).filter((m) => m.from !== 'me' && !m.read).length

/** 1 Vragen beantwoorden (nog niet verstuurd) · 2 Verstuurd naar werkgever · 3 Uitnodiging / gesprek */
export function stage(a: Application, now: number) {
  const d = delivered(a, now)
  if (d.some((m) => m.kind === 'invite')) return 3
  if (d.some((m) => m.from === 'system' && m.subject === 'Sollicitatie compleet')) return 2
  return 1
}
export const STAGES = ['Gestart', 'Vragen beantwoorden', 'Verstuurd naar werkgever', 'Gesprek']

/** Aantal onderdelen (vragen, skills) dat je nog moet afronden voordat de sollicitatie wordt verstuurd. */
export const openTasks = (a: Application, now: number) => delivered(a, now).filter((m) => !m.done && (m.kind === 'screening' || m.kind === 'skills')).length
export const invitePending = (a: Application, now: number) => delivered(a, now).some((m) => m.kind === 'invite' && !m.done)

export type Status = { label: string; hint: string; tone: 'todo' | 'sent' | 'invite' | 'done' }
export function statusOf(a: Application, now: number): Status {
  const s = stage(a, now)
  const open = openTasks(a, now)
  const company = vacancyById(a.vacancyId)?.company ?? 'de werkgever'
  if (s === 1) return { label: 'Nog niet verstuurd', tone: 'todo', hint: open > 0 ? `Beantwoord eerst ${open === 1 ? 'nog 1 onderdeel' : `nog ${open} onderdelen`}. Pas daarna ziet ${company} je sollicitatie.` : 'Er komt nog een bericht met vragen binnen. Pas daarna wordt je sollicitatie verstuurd.' }
  if (s === 2) return { label: 'Verstuurd naar werkgever', tone: 'sent', hint: `${company} bekijkt je sollicitatie. Je hoort snel van ze.` }
  if (invitePending(a, now)) return { label: 'Uitnodiging: kies een moment', tone: 'invite', hint: `${company} wil kennismaken. Kies een moment dat jou past.` }
  return { label: 'Gesprek gepland', tone: 'done', hint: `Je afspraak met ${company} staat.` }
}

export type Notif = { id: string; tone: 'todo' | 'info' | 'warn'; title: string; text: string; to: string; at: number }
/** Meldingen voor het belletje: acties die op jou wachten, nieuwe berichten en de account-hint. */
export function notifications(st: State, now: number): Notif[] {
  const out: Notif[] = []
  for (const a of st.apps) {
    const v = vacancyById(a.vacancyId)!
    const d = delivered(a, now)
    const s = statusOf(a, now)
    if (s.tone === 'todo' && openTasks(a, now) > 0) out.push({ id: a.id, tone: 'todo', title: `${v.title} is nog niet verstuurd`, text: s.hint, to: '/berichten/' + a.id, at: d.at(-1)?.at ?? a.createdAt })
    else if (s.tone === 'invite') out.push({ id: a.id, tone: 'todo', title: `Uitnodiging van ${v.company}`, text: 'Kies een moment voor een kennismaking.', to: '/berichten/' + a.id, at: d.at(-1)?.at ?? a.createdAt })
    else if (unreadCount(a, now) > 0) {
      const last = d.filter((m) => m.from !== 'me' && !m.read).at(-1)
      out.push({ id: a.id, tone: 'info', title: `Nieuw bericht van ${v.company}`, text: last?.subject ?? v.title, to: '/berichten/' + a.id, at: last?.at ?? a.createdAt })
    }
  }
  out.sort((x, y) => (x.tone === y.tone ? y.at - x.at : x.tone === 'todo' ? -1 : 1))
  if (!st.profile.created && (st.saved.length > 0 || st.profiles.length > 0)) out.push({ id: 'account', tone: 'warn', title: 'Je gegevens staan alleen op dit apparaat', text: 'Maak een account om je bewaarde vacatures en zoekprofielen veilig te houden.', to: '/bewaard', at: 0 })
  return out
}

// Acties ------------------------------------------------------------------

const sys = (body: string, subject: string, delay: number, extra: Partial<Msg> = {}): Msg => ({
  id: id(), from: 'system', who: 'Swipe4Work', at: Date.now() + delay, subject, body, kind: 'text', read: false, ...extra,
})

export const actions = {
  /** Bewaar de voorgestelde (aangevinkte) zoekprofielen uit het cv. */
  saveSuggestedProfiles(list: { name: string; prefs: Filters }[], cv: Cv | null) {
    const added: SearchProfile[] = list.map((x) => ({ id: id(), name: x.name.trim() || autoName(x.prefs), prefs: withDefaults(x.prefs), notify: true, scout: false }))
    update((s) => ({
      ...s,
      welcomeOpen: false,
      profiles: [...s.profiles, ...added],
      activeProfileId: added[0]?.id ?? s.activeProfileId,
      profile: cv ? fillFromCv(s.profile, cv) : s.profile,
    }))
  },
  setDraft(key: string, f: Filters | null) {
    update((s) => {
      const drafts = { ...s.drafts }
      const base = key === '__search' ? null : s.profiles.find((p) => p.id === key)?.prefs
      if (!f || (base && JSON.stringify(base) === JSON.stringify(f))) delete drafts[key]
      else drafts[key] = f
      return { ...s, drafts }
    })
  },
  blockCompany(name: string) {
    update((s) => ({ ...s, blocked: { ...s.blocked, companies: [...new Set([...s.blocked.companies, name])] } }))
  },
  blockFunctie(term: string) {
    const t = term.trim()
    if (t) update((s) => ({ ...s, blocked: { ...s.blocked, functies: [...new Set([...s.blocked.functies, t])] } }))
  },
  unblock(kind: 'companies' | 'functies', value: string) {
    update((s) => ({ ...s, blocked: { ...s.blocked, [kind]: s.blocked[kind].filter((x) => x !== value) } }))
  },
  dismissWelcome() {
    update((s) => ({ ...s, welcomeOpen: false }))
  },
  showWelcome() {
    update((s) => ({ ...s, welcomeOpen: true }))
  },
  /** Cv ingelezen (gesimuleerd): vult het profiel aan. */
  importCv(cv: Cv) {
    update((s) => ({ ...s, profile: fillFromCv(s.profile, cv) }))
  },
  markSeen(ids: string[]) {
    const fresh = ids.filter((x) => !state.seen.includes(x))
    if (fresh.length) update((s) => ({ ...s, seen: [...s.seen, ...fresh] }))
  },
  resetSeen() {
    update((s) => ({ ...s, seen: [] }))
  },
  toggleSave(vid: string) {
    update((s) => ({ ...s, saved: s.saved.includes(vid) ? s.saved.filter((x) => x !== vid) : [vid, ...s.saved] }))
  },
  hintSeen() {
    if (!state.hintSeen) update((s) => ({ ...s, hintSeen: true }))
  },
  addSearchProfile(name: string, prefs: Filters) {
    const p: SearchProfile = { id: id(), name: name.trim() || autoName(prefs), prefs, notify: true, scout: false }
    update((s) => ({ ...s, profiles: [...s.profiles, p], activeProfileId: p.id }))
    return p.id
  },
  patchSearchProfile(pid: string, patch: Partial<SearchProfile>) {
    update((s) => {
      const drafts = { ...s.drafts }
      if (patch.prefs) delete drafts[pid]
      return { ...s, drafts, profiles: s.profiles.map((p) => (p.id === pid ? { ...p, ...patch } : p)) }
    })
  },
  deleteSearchProfile(pid: string) {
    update((s) => {
      const profiles = s.profiles.filter((p) => p.id !== pid)
      return { ...s, profiles, activeProfileId: s.activeProfileId === pid ? profiles[0]?.id ?? '' : s.activeProfileId }
    })
  },
  setActive(pid: string) {
    update((s) => ({ ...s, activeProfileId: pid }))
  },
  /** Gesimuleerd: er is geen echte server, een account is alleen een vlag in de browser. */
  register(name: string, email: string) {
    update((s) => ({ ...s, profile: { ...s.profile, created: true, name: name.trim(), email: email.trim() } }))
  },
  login(email: string) {
    update((s) => ({ ...s, profile: { ...s.profile, created: true, email: email.trim(), name: s.profile.name || email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) } }))
  },
  logout() {
    update((s) => ({ ...s, profile: { ...s.profile, created: false } }))
  },
  patchProfile(patch: Partial<Profile>) {
    update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
  },

  apply(vid: string): string {
    const v = vacancyById(vid)!
    const existing = state.apps.find((a) => a.vacancyId === vid)
    if (existing) return existing.id
    const have = state.profile.skills.map((x) => x.toLowerCase())
    const missing = v.skills.filter((sk) => !have.includes(sk.toLowerCase()))
    const first = state.profile.name.split(' ')[0] || 'daar'
    const thread: Msg[] = [
      sys(`Hoi ${first}, je sollicitatie voor ${v.title} bij ${v.company} is gestart, maar nog niet verstuurd. Zonder cv of motivatiebrief, dat hoeft hier niet.\n\nBeantwoord eerst een paar korte vragen. Pas daarna ziet ${v.company} je sollicitatie. Dat scheelt hen tijd, en jou een hoop heen-en-weer.`, 'Sollicitatie gestart', 0),
      sys(`${v.company} wil graag een paar dingen weten die niet in je profiel staan. Beantwoord ze rustig, het zijn er ${screeningFor(v).length}.`, 'Een paar vragen van ' + v.company, 4000, { kind: 'screening', questions: screeningFor(v) }),
    ]
    if (missing.length)
      thread.push(sys(`${v.company} zoekt iemand met de volgende skills. Een paar daarvan staan nog niet in je profiel. Heb je ze wel? Voeg ze dan direct toe, dan komt je sollicitatie sterker binnen. Heb je ze niet? Geen probleem, je kunt gewoon solliciteren.`, 'Skills die ' + v.company + ' zoekt', 9000, { kind: 'skills', missing }))
    const app: Application = { id: id(), vacancyId: vid, createdAt: Date.now(), screeningDone: false, skillsDone: missing.length === 0, thread }
    update((s) => {
      return { ...s, onboarded: true, saved: s.saved.filter((x) => x !== vid), apps: [app, ...s.apps] }
    })
    return app.id
  },

  answerScreening(aid: string, mid: string, answers: Record<string, string>) {
    patchApp(aid, (a) => {
      const v = vacancyById(a.vacancyId)!
      const thread = a.thread.map((m) => (m.id === mid ? { ...m, done: true, answers } : m))
      thread.push({ id: id(), from: 'me', who: 'Jij', at: Date.now(), subject: 'Je hebt de vragen beantwoord', body: 'Je antwoorden zijn bewaard bij je sollicitatie.', kind: 'text', read: true })
      void v
      return { ...a, screeningDone: true, thread }
    })
    completeIfReady(aid)
  },
  resolveSkills(aid: string, mid: string, added: string[]) {
    update((s) => ({ ...s, profile: { ...s.profile, skills: [...new Set([...s.profile.skills, ...added])] } }))
    patchApp(aid, (a) => ({
      ...a,
      skillsDone: true,
      thread: [
        ...a.thread.map((m) => (m.id === mid ? { ...m, done: true, answers: { added: added.join(', ') } } : m)),
        { id: id(), from: 'me', who: 'Jij', at: Date.now(), subject: 'Skills afgerond', body: added.length ? `Toegevoegd aan je profiel: ${added.join(', ')}.` : 'Je laat je profiel zoals het is.', kind: 'text', read: true },
      ],
    }))
    completeIfReady(aid)
  },
  pickSlot(aid: string, mid: string, slot: string) {
    patchApp(aid, (a) => {
      const v = vacancyById(a.vacancyId)!
      return {
        ...a,
        thread: [
          ...a.thread.map((m) => (m.id === mid ? { ...m, done: true, chosen: slot } : m)),
          { id: id(), from: 'me', who: 'Jij', at: Date.now(), subject: 'Moment gekozen', body: `Je hebt ${slot.toLowerCase()} gekozen.`, kind: 'text', read: true },
          { id: id(), from: 'employer', who: `${v.contact} · ${v.company}`, at: Date.now() + 3500, subject: 'Afspraak bevestigd', body: `Top, genoteerd voor ${slot.toLowerCase()}. Je kunt gewoon binnenlopen bij ons kantoor in ${v.city}, vraag bij de ingang naar ${v.contact.split(' ')[0]}. We zetten de koffie alvast klaar. Tot dan!`, kind: 'text', read: false },
        ],
      }
    })
  },
  reply(aid: string, text: string) {
    patchApp(aid, (a) => {
      const v = vacancyById(a.vacancyId)!
      return {
        ...a,
        thread: [
          ...a.thread,
          { id: id(), from: 'me', who: 'Jij', at: Date.now(), body: text, kind: 'text', read: true },
          { id: id(), from: 'employer', who: `${v.contact} · ${v.company}`, at: Date.now() + 6000, subject: 'Re: je bericht', body: `Dank voor je reactie! Ik heb het bij je sollicitatie gezet en kom er deze week op terug.\n\nGroet, ${v.contact.split(' ')[0]}`, kind: 'text', read: false },
        ],
      }
    })
  },
  markRead(aid: string) {
    const a = state.apps.find((x) => x.id === aid)
    if (!a || !a.thread.some((m) => !m.read && m.at <= Date.now())) return
    patchApp(aid, (x) => ({ ...x, thread: x.thread.map((m) => (m.at <= Date.now() ? { ...m, read: true } : m)) }))
  },
  /** Demo: laat alle onderweg zijnde berichten nu binnenkomen. */
  fastForward() {
    update((s) => ({ ...s, apps: s.apps.map((a) => ({ ...a, thread: a.thread.map((m) => (m.at > Date.now() ? { ...m, at: Date.now() } : m)) })) }))
  },
  /** Demo: werkgever stuurt een los bericht aan de nieuwste sollicitatie. */
  employerPing() {
    const a = state.apps[0]
    if (!a) return false
    const v = vacancyById(a.vacancyId)!
    patchApp(a.id, (x) => ({ ...x, thread: [...x.thread, { id: id(), from: 'employer', who: `${v.contact} · ${v.company}`, at: Date.now(), subject: 'Even een vraagje', body: `Hoi! Bij het doorlezen van je sollicitatie vroegen we ons af: heb je ervaring met werken in een team van deze grootte? Laat het gerust weten, een paar zinnen is genoeg.`, kind: 'text', read: false }] }))
    return true
  },
  reset() {
    localStorage.removeItem(KEY)
    set(initial())
    window.location.hash = '/'
  },
}

function patchApp(aid: string, fn: (a: Application) => Application) {
  update((s) => ({ ...s, apps: s.apps.map((a) => (a.id === aid ? fn(a) : a)) }))
}

function completeIfReady(aid: string) {
  const a = state.apps.find((x) => x.id === aid)
  if (!a || !a.screeningDone || !a.skillsDone) return
  if (a.thread.some((m) => m.subject === 'Sollicitatie compleet')) return
  const v = vacancyById(a.vacancyId)!
  const first = state.profile.name.split(' ')[0] || 'daar'
  patchApp(aid, (x) => ({
    ...x,
    thread: [
      ...x.thread,
      sys(`Dank je wel, ${first}. Je sollicitatie is nu verstuurd en ligt bij ${v.company}. Zij hoeven niets meer na te vragen, dus dit gaat sneller.`, 'Sollicitatie compleet', 2000),
      {
        id: id(), from: 'employer', who: `${v.contact} · ${v.company}`, at: Date.now() + 13000, subject: 'Zullen we kennismaken?',
        body: `Hoi ${first},\n\nBedankt voor je sollicitatie en voor het snelle beantwoorden van de vragen. Dat helpt enorm. We zijn enthousiast en willen je graag leren kennen, bij ons op kantoor in ${v.city} en gewoon onder het genot van een bakje koffie (ongeveer 30 minuten).\n\nKies hieronder een moment dat jou past.\n\nGroet,\n${v.contact}, ${v.contactRole}`,
        kind: 'invite', slots: SLOTS, read: false,
      },
    ],
  }))
}
