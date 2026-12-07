import { useEffect, useState, useSyncExternalStore } from 'react'
import { type Blocklist, type Filters, type Question, SLOTS, autoName, screeningFor, setBlocklist, vacancyById, withDefaults } from './data'

export type SearchProfile = { id: string; name: string; prefs: Filters; notify: boolean; scout: boolean }
export type Cv = { file: string; name: string; email: string; functie: string; regio: string; skills: string[]; ervaring: string[]; woonplaats: string; huidigeBaan: string; opleiding: string; eerder: string }
export type Profile = {
  created: boolean
  name: string
  email: string
  skills: string[]
  cv: Cv | null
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
  welcomeSeen: boolean
  /** Tijdelijke (nog niet opgeslagen) filters per zoekprofiel; sleutel '__search' is de zoekpagina. */
  drafts: Record<string, Filters>
  blocked: Blocklist
}

const KEY = 's4w2-proto-v2'

const emptyProfile = (): Profile => ({ created: false, name: '', email: '', skills: [], cv: null })
const initial = (): State => ({
  onboarded: true,
  profiles: [],
  activeProfileId: '',
  profile: emptyProfile(),
  saved: [],
  apps: [],
  hintSeen: false,
  welcomeSeen: false,
  drafts: {},
  blocked: { companies: [], functies: [] },
})

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      const merged: State = { ...initial(), ...parsed }
      if (parsed.welcomeSeen === undefined) merged.welcomeSeen = !!parsed.onboarded // bestaande gebruikers zien het welkomstvenster niet opnieuw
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

/** 0 Verstuurd · 1 Aanvullen · 2 Bij werkgever · 3 Gesprek */
export function stage(a: Application, now: number) {
  const d = delivered(a, now)
  if (d.some((m) => m.kind === 'invite')) return 3
  if (d.some((m) => m.from === 'system' && m.subject === 'Sollicitatie compleet')) return 2
  return 1
}
export const STAGES = ['Verstuurd', 'Aanvullen', 'Bij werkgever', 'Gesprek']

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
      welcomeSeen: true,
      profiles: [...s.profiles, ...added],
      activeProfileId: added[0]?.id ?? s.activeProfileId,
      profile: { ...s.profile, cv: cv ?? s.profile.cv, skills: cv ? [...new Set([...s.profile.skills, ...cv.skills])] : s.profile.skills },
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
    update((s) => ({ ...s, welcomeSeen: true }))
  },
  showWelcome() {
    update((s) => ({ ...s, welcomeSeen: false }))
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
      sys(`Hoi ${first}, je sollicitatie voor ${v.title} bij ${v.company} is binnen. Zonder cv of motivatiebrief, dat hoeft hier niet.\n\nVoordat ${v.company} ernaar kijkt, vragen wij je nog een paar dingen. Dat scheelt hen tijd, en jou een hoop heen-en-weer. Je ontvangt zo meteen een bericht met een paar korte vragen.`, 'Sollicitatie ontvangen', 0),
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
      thread.push({ id: id(), from: 'me', who: 'Jij', at: Date.now(), subject: 'Re: ' + (thread.find((m) => m.id === mid)?.subject ?? ''), body: 'Mijn antwoorden staan hierboven.', kind: 'text', read: true })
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
        { id: id(), from: 'me', who: 'Jij', at: Date.now(), body: added.length ? `Toegevoegd aan mijn profiel: ${added.join(', ')}.` : 'Ik laat mijn profiel zoals het is.', kind: 'text', read: true },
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
          { id: id(), from: 'me', who: 'Jij', at: Date.now(), body: `${slot} past mij goed.`, kind: 'text', read: true },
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
      sys(`Dank je wel, ${first}. Je sollicitatie is nu compleet en ligt bij ${v.company}. Zij hoeven niets meer na te vragen, dus dit gaat sneller.`, 'Sollicitatie compleet', 2000),
      {
        id: id(), from: 'employer', who: `${v.contact} · ${v.company}`, at: Date.now() + 13000, subject: 'Zullen we kennismaken?',
        body: `Hoi ${first},\n\nBedankt voor je sollicitatie en voor het snelle beantwoorden van de vragen. Dat helpt enorm. We zijn enthousiast en willen je graag leren kennen, bij ons op kantoor in ${v.city} en gewoon onder het genot van een bakje koffie (ongeveer 30 minuten).\n\nKies hieronder een moment dat jou past.\n\nGroet,\n${v.contact}, ${v.contactRole}`,
        kind: 'invite', slots: SLOTS, read: false,
      },
    ],
  }))
}
