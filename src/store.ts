import { useEffect, useState, useSyncExternalStore } from 'react'
import { type Blocklist, type Filters, SLOTS, autoName, screeningFor, setBlocklist, vacancyById, withDefaults } from './data'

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

export const profileChecks = (p: Profile): [string, boolean][] => [
  ['Korte functieomschrijving', !!p.headline],
  ['Over mij', !!p.summary],
  ['Werkervaring', p.werk.length > 0],
  ['Opleiding', p.opleidingen.length > 0],
  ['Minstens 3 skills', p.skills.length >= 3],
  ['Talen', p.talen.length > 0],
  ['Telefoonnummer en woonplaats', !!p.phone && !!p.city],
]
export const profilePct = (p: Profile) => {
  const c = profileChecks(p)
  return Math.round((c.filter(([, ok]) => ok).length / c.length) * 100)
}
/** Minimaal profielpercentage om te mogen solliciteren. */
export const MIN_PROFILE = 70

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

export type Phase = 'prepare' | 'sent' | 'interest' | 'interview' | 'rejected' | 'hired' | 'withdrawn'
export type Outcome = { kind: 'rejected' | 'hired' | 'withdrawn'; reason?: string; at: number; afterInterview: boolean }
export type Application = {
  id: string
  vacancyId: string
  createdAt: number
  /** Antwoorden op de screeningsvragen (incl. motivatie); null = nog niet beantwoord. */
  answers: Record<string, string> | null
  /** Skills die je bij deze sollicitatie hebt toegevoegd; null = nog niet gekeken. */
  skillsAdded: string[] | null
  /** Moment waarop de sollicitatie naar de werkgever is gegaan; null = nog in voorbereiding. */
  sentAt: number | null
  /** Moment waarop de werkgever interesse toont (gesimuleerd, kan in de toekomst liggen). */
  interestAt: number | null
  slot: string | null
  outcome: Outcome | null
  /** Laatste fase die je hebt bekeken; verschilt die van de huidige fase, dan is er nieuws. */
  seen: Phase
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
      // oude sollicitaties (chatmodel) zijn niet meer te tonen
      merged.apps = (merged.apps as Application[]).filter((a) => 'answers' in a && 'seen' in a)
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

export const getState = () => state
let state: State = load()
setBlocklist(state.blocked)
const listeners = new Set<() => void>()
function set(next: State) {
  next = advance(next)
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

export const skillsMissing = (a: Application, p: Profile) => {
  const have = p.skills.map((x) => x.toLowerCase())
  return (vacancyById(a.vacancyId)?.skills ?? []).filter((sk) => !have.includes(sk.toLowerCase()))
}
export const profileOk = (p: Profile) => profilePct(p) >= MIN_PROFILE
export const skillsDone = (a: Application, p: Profile) => a.skillsAdded !== null || skillsMissing(a, p).length === 0
export const prepDone = (a: Application, p: Profile) => ({ profile: profileOk(p), screening: !!a.answers, skills: skillsDone(a, p) })
export const openTasks = (a: Application, p: Profile) => Object.values(prepDone(a, p)).filter((x) => !x).length

export function phase(a: Application, now: number): Phase {
  if (a.outcome) return a.outcome.kind
  if (!a.sentAt) return 'prepare'
  if (a.slot) return 'interview'
  if (a.interestAt && a.interestAt <= now) return 'interest'
  return 'sent'
}
export const isClosed = (a: Application) => !!a.outcome
export const needsAction = (a: Application, now: number) => ['prepare', 'interest'].includes(phase(a, now))
export const isNews = (a: Application, now: number) => ['interest', 'rejected', 'hired'].includes(phase(a, now)) && a.seen !== phase(a, now)

export const STAGES = ['Voorbereiden', 'Verzonden', 'Interesse', 'Gesprek', 'Afgerond']
export const stageIndex = (ph: Phase) => ({ prepare: 0, sent: 1, interest: 2, interview: 3, rejected: 4, hired: 4, withdrawn: 4 })[ph]

export type Status = { label: string; hint: string; tone: 'todo' | 'sent' | 'invite' | 'done' | 'closed' | 'hired' }
export function statusOf(a: Application, p: Profile, now: number): Status {
  const ph = phase(a, now)
  const company = vacancyById(a.vacancyId)?.company ?? 'de werkgever'
  const open = openTasks(a, p)
  switch (ph) {
    case 'prepare': return { label: 'Sollicitatie voorbereiden', tone: 'todo', hint: `Nog ${open === 1 ? '1 onderdeel' : `${open} onderdelen`} af te ronden. Pas daarna wordt je sollicitatie naar ${company} verzonden.` }
    case 'sent': return { label: 'Sollicitatie verzonden', tone: 'sent', hint: `${company} heeft je sollicitatie ontvangen en bekijkt die.` }
    case 'interest': return { label: `${company} heeft interesse`, tone: 'invite', hint: 'Ze nemen contact met je op. Je kunt alvast een moment voor een gesprek voorstellen.' }
    case 'interview': return { label: 'Gesprek gepland', tone: 'done', hint: `${a.slot} bij ${company}.` }
    case 'rejected': return { label: 'Afgewezen', tone: 'closed', hint: a.outcome?.reason ?? 'De sollicitatie is afgesloten.' }
    case 'withdrawn': return { label: 'Afgebroken door jou', tone: 'closed', hint: a.outcome?.reason ? `Reden: ${a.outcome.reason}` : 'Je hebt deze sollicitatie afgebroken.' }
    case 'hired': return { label: 'Aangenomen', tone: 'hired', hint: `Gefeliciteerd, ${company} wil met je verder.` }
  }
}

export type Notif = { id: string; tone: 'todo' | 'info' | 'warn'; title: string; text: string; to: string; at: number }
/** Meldingen voor het belletje: acties die op jou wachten, nieuws over sollicitaties en de account-hint. */
export function notifications(st: State, now: number): Notif[] {
  const out: Notif[] = []
  for (const a of st.apps) {
    const v = vacancyById(a.vacancyId)!
    const ph = phase(a, now)
    const s = statusOf(a, st.profile, now)
    const at = a.outcome?.at ?? a.sentAt ?? a.createdAt
    if (ph === 'prepare') out.push({ id: a.id, tone: 'todo', title: `${v.title}: nog niet verzonden`, text: s.hint, to: '/sollicitaties/' + a.id, at })
    else if (isNews(a, now)) out.push({ id: a.id, tone: 'info', title: ph === 'interest' ? `${v.company} heeft interesse` : ph === 'hired' ? `Aangenomen bij ${v.company}` : `Update van ${v.company}`, text: s.hint, to: '/sollicitaties/' + a.id, at: ph === 'interest' ? a.interestAt ?? at : at })
  }
  out.sort((x, y) => (x.tone === y.tone ? y.at - x.at : x.tone === 'todo' ? -1 : 1))
  if (!st.profile.created && (st.saved.length > 0 || st.profiles.length > 0)) out.push({ id: 'account', tone: 'warn', title: 'Je gegevens staan alleen op dit apparaat', text: 'Maak een account om je bewaarde vacatures en zoekprofielen veilig te houden.', to: '/bewaard', at: 0 })
  return out
}

/** Zodra profiel, vragen en skills op orde zijn, gaat de sollicitatie vanzelf naar de werkgever. */
function advance(s: State): State {
  let changed = false
  const apps = s.apps.map((a) => {
    if (a.sentAt || a.outcome || !(profileOk(s.profile) && a.answers && skillsDone(a, s.profile))) return a
    changed = true
    const t = Date.now()
    return { ...a, sentAt: t, interestAt: t + 14000 }
  })
  return changed ? { ...s, apps } : s
}

// Acties ------------------------------------------------------------------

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
  /** Gesimuleerd: een account met alleen een e-mailadres of telefoonnummer (of via Google/LinkedIn). */
  signup(identifier: string, name = '') {
    const t = identifier.trim()
    const isMail = t.includes('@')
    const nice = isMail ? t.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : ''
    update((s) => ({ ...s, profile: { ...s.profile, created: true, name: s.profile.name || name || nice, email: isMail ? t : s.profile.email, phone: !isMail && !s.profile.phone ? t : s.profile.phone } }))
  },
  login(identifier: string) {
    actions.signup(identifier)
  },
  logout() {
    update((s) => ({ ...s, profile: { ...s.profile, created: false } }))
  },
  patchProfile(patch: Partial<Profile>) {
    update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
  },

  apply(vid: string): string {
    const existing = state.apps.find((a) => a.vacancyId === vid)
    if (existing) return existing.id
    const app: Application = { id: id(), vacancyId: vid, createdAt: Date.now(), answers: null, skillsAdded: null, sentAt: null, interestAt: null, slot: null, outcome: null, seen: 'prepare' }
    update((s) => ({ ...s, onboarded: true, saved: s.saved.filter((x) => x !== vid), apps: [app, ...s.apps] }))
    return app.id
  },
  saveAnswers(aid: string, answers: Record<string, string>) {
    patchApp(aid, (a) => ({ ...a, answers }))
  },
  resolveSkills(aid: string, added: string[]) {
    update((s) => ({ ...s, profile: { ...s.profile, skills: [...new Set([...s.profile.skills, ...added])] } }))
    patchApp(aid, (a) => ({ ...a, skillsAdded: added }))
  },
  pickSlot(aid: string, slot: string) {
    patchApp(aid, (a) => ({ ...a, slot }))
  },
  /** Jij breekt de sollicitatie af, met een reden. */
  withdraw(aid: string, reason: string) {
    patchApp(aid, (a) => (a.outcome ? a : { ...a, outcome: { kind: 'withdrawn', reason, at: Date.now(), afterInterview: !!a.slot } }))
  },
  /** Je hebt de huidige stand van deze sollicitatie gezien. */
  viewApp(aid: string) {
    const a = state.apps.find((x) => x.id === aid)
    if (!a) return
    const ph = phase(a, Date.now())
    if (a.seen !== ph) patchApp(aid, (x) => ({ ...x, seen: ph }))
  },
  /** Demo: werkgever laat nu van zich horen. Geeft false als er geen passende sollicitatie is. */
  simulate(kind: 'prepare' | 'interest' | 'interview' | 'reject' | 'rejectAfter' | 'hire'): boolean {
    const now = Date.now()
    const pick = (fn: (a: Application) => boolean) => state.apps.find(fn)
    if (kind === 'prepare') {
      const a = pick((x) => !x.sentAt && !x.outcome)
      if (!a) return false
      const v = vacancyById(a.vacancyId)!
      const answers = Object.fromEntries(screeningFor(v).map((q) => [q.id, q.type === 'text' ? 'Ik werk graag in een team waar ik kan groeien.' : q.options?.[0] ?? 'Ja']))
      update((s) => ({ ...s, profile: fillFromCv(s.profile, DEMO_CV) }))
      patchApp(a.id, (x) => ({ ...x, answers: x.answers ?? answers, skillsAdded: x.skillsAdded ?? [] }))
      return true
    }
    const a = pick((x) => !!x.sentAt && !x.outcome)
    if (!a) return false
    const post = ['Iemand anders aangenomen', 'Een andere kandidaat sluit beter aan', 'Salariswensen liggen te ver uit elkaar']
    const pre = ['Iemand anders aangenomen', 'Te weinig werkervaring', 'Je ervaring sluit niet genoeg aan', 'De vacature is ingetrokken']
    const rnd = (l: string[]) => l[Math.floor(Math.random() * l.length)]
    if (kind === 'interest') patchApp(a.id, (x) => ({ ...x, interestAt: now }))
    else if (kind === 'interview') patchApp(a.id, (x) => ({ ...x, interestAt: x.interestAt ?? now, slot: x.slot ?? SLOTS[0] }))
    else if (kind === 'reject') patchApp(a.id, (x) => ({ ...x, outcome: { kind: 'rejected', reason: rnd(pre), at: now, afterInterview: !!x.slot } }))
    else if (kind === 'rejectAfter') patchApp(a.id, (x) => ({ ...x, interestAt: x.interestAt ?? now, slot: x.slot ?? SLOTS[0], outcome: { kind: 'rejected', reason: rnd(post), at: now, afterInterview: true } }))
    else patchApp(a.id, (x) => ({ ...x, interestAt: x.interestAt ?? now, slot: x.slot ?? SLOTS[0], outcome: { kind: 'hired', at: now, afterInterview: true } }))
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

export const WITHDRAW_REASONS = {
  before: ['Ik heb geen interesse meer', 'Ik heb ergens anders werk gevonden', 'De vacature past toch niet bij mij', 'Het kost me te veel tijd', 'Anders'],
  after: ['Ik heb ergens anders werk gevonden', 'Ik heb geen interesse meer', 'De voorwaarden (salaris, uren) passen niet', 'De reistijd is te lang', 'Anders'],
}
