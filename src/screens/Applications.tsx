import { useEffect, useState, type ReactNode } from 'react'
import { type Question, SLOTS, initials, screeningFor, vacancyById } from '../data'
import { type Route, href } from '../router'
import { type Application, DEMO_CV, WITHDRAW_REASONS, STAGES, actions, isClosed, needsAction, isNews, openTasks, phase, prepDone, profileChecks, profilePct, MIN_PROFILE, skillsMissing, stageIndex, statusOf, useNow, useStore } from '../store'
import { Btn, Chip, Icon, Modal, TopBar, timeAgo, useDesktop } from '../ui'

type Filter = 'alle' | 'actie' | 'open' | 'gesloten'
const FILTERS: [Filter, string][] = [['alle', 'Alle'], ['actie', 'Actie nodig'], ['open', 'Open'], ['gesloten', 'Gesloten']]
const activity = (a: Application) => a.outcome?.at ?? a.sentAt ?? a.createdAt

function AppCard({ a, now, selected }: { a: Application; now: number; selected: boolean }) {
  const st = useStore()
  const v = vacancyById(a.vacancyId)!
  const s = statusOf(a, st.profile, now)
  const ph = phase(a, now)
  const todo = needsAction(a, now) && !isClosed(a)
  const news = isNews(a, now)
  return (
    <a className={`app-card ${s.tone}${selected ? ' sel' : ''}`} href={href(`/sollicitaties/${a.id}`)}>
      <span className="ac-top">
        <span className="avatar">{initials(v.company)}</span>
        <span className="ac-title"><b>{v.title}</b><small className="muted">{v.company}</small></span>
        {news && <span className="dot static">1</span>}
      </span>
      <span className={`status-pill ${s.tone}`}><i />{s.label}</span>
      <span className="ac-hint">{s.hint}</span>
      <span className="mini-steps" aria-hidden>{STAGES.map((l, i) => <i key={l} className={i <= stageIndex(ph) ? 'on' : ''} />)}</span>
      <span className="ac-foot">
        <small className="muted">{isClosed(a) ? `Afgesloten ${timeAgo(activity(a), now)}` : `Gestart ${timeAgo(a.createdAt, now)}`}</small>
        {todo && <span className="ac-cta">{ph === 'interest' ? 'Bekijken' : 'Nu afronden'} <Icon n="arrow" size={14} /></span>}
      </span>
    </a>
  )
}

export function ApplicationList({ selected }: { selected?: string }) {
  const st = useStore()
  const now = useNow()
  const [filter, setFilter] = useState<Filter>('alle')
  const apps = [...st.apps].sort((a, b) => activity(b) - activity(a))
  const action = apps.filter((a) => !isClosed(a) && needsAction(a, now))
  const running = apps.filter((a) => !isClosed(a) && !needsAction(a, now))
  const closed = apps.filter(isClosed)
  const counts: Record<Filter, number> = { alle: apps.length, actie: action.length, open: action.length + running.length, gesloten: closed.length }
  const shown = { alle: apps, actie: action, open: [...action, ...running], gesloten: closed }[filter]
  const list = (l: Application[]) => <div className="list">{l.map((a) => <AppCard key={a.id} a={a} now={now} selected={a.id === selected} />)}</div>

  return (
    <>
      <TopBar title="Sollicitaties" />
      <div className="pad">
        {apps.length === 0 ? (
          <div className="empty">
            <span className="empty-emoji">📋</span>
            <h3>Nog geen sollicitaties</h3>
            <p>Solliciteer op een vacature en je volgt hier elke stap: voorbereiden, verzenden, de reactie van de werkgever en het besluit.</p>
            <Btn kind="yellow" to="/feed">Naar Voor jou</Btn>
          </div>
        ) : (
          <>
            <div className="chips filter-row" role="tablist" aria-label="Filter sollicitaties">
              {FILTERS.map(([k, l]) => <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{l} <small className="cnt">{counts[k]}</small></Chip>)}
            </div>
            {shown.length === 0 && <p className="muted small-note">Geen sollicitaties in deze selectie.</p>}
            {filter === 'alle' ? (
              <>
                {action.length > 0 && <><h2 className="group-h todo"><i className="dot static">{action.length}</i> Actie nodig</h2>{list(action)}</>}
                {running.length > 0 && <><h2 className="group-h">Lopend</h2>{list(running)}</>}
                {closed.length > 0 && <><h2 className="group-h">Gesloten</h2>{list(closed)}</>}
              </>
            ) : list(shown)}
          </>
        )}
      </div>
    </>
  )
}

function Screening({ a, qs }: { a: Application; qs: Question[] }) {
  const [ans, setAns] = useState<Record<string, string>>(a.answers ?? {})
  const done = !!a.answers
  const complete = qs.every((q) => (ans[q.id] ?? '').trim())
  const set = (id: string, v: string) => !done && setAns((x) => ({ ...x, [id]: v }))
  return (
    <div className="inline-form">
      {qs.map((q, i) => (
        <div key={q.id} className="q">
          <p><b>{i + 1}.</b> {q.q}</p>
          {q.type === 'yesno' && <div className="chips">{['Ja', 'Nee'].map((o) => <Chip key={o} active={ans[q.id] === o} onClick={done ? undefined : () => set(q.id, o)}>{o}</Chip>)}</div>}
          {q.type === 'choice' && <div className="chips">{q.options!.map((o) => <Chip key={o} active={ans[q.id] === o} onClick={done ? undefined : () => set(q.id, o)}>{o}</Chip>)}</div>}
          {q.type === 'text' && <textarea rows={3} value={ans[q.id] ?? ''} readOnly={done} onChange={(e) => set(q.id, e.target.value)} placeholder="Typ je antwoord…" />}
        </div>
      ))}
      {!done && <Btn kind="yellow" disabled={!complete} onClick={() => actions.saveAnswers(a.id, ans)}>Antwoorden opslaan</Btn>}
      {!done && !complete && <p className="muted small-note">Beantwoord alle vragen om verder te gaan.</p>}
    </div>
  )
}

type StepState = 'done' | 'active' | 'upcoming' | 'fail' | 'success'

/** Eén fase van de sollicitatie. Actieve fases staan open, afgeronde zijn ingeklapt. */
function Step({ icon, title, state, summary, children, hide }: { icon: string; title: string; state: StepState; summary?: string; children?: ReactNode; hide?: boolean }) {
  const [pref, setPref] = useState<boolean | null>(null)
  useEffect(() => setPref(null), [state])
  if (hide) return null
  const upcoming = state === 'upcoming'
  const open = !upcoming && (pref ?? (state === 'active' || state === 'fail' || state === 'success'))
  const dot = state === 'done' || state === 'success' ? 'check' : state === 'fail' ? 'x' : icon
  return (
    <li className={`tl-item step st-${state}${open ? ' is-open' : ''}`} data-step={title} id={state === 'active' ? 'active-step' : undefined}>
      <i className="tl-dot"><Icon n={dot} size={14} /></i>
      <div className="tl-card">
        <button className="step-head" disabled={upcoming} aria-expanded={open} onClick={() => setPref(!open)}>
          <span className="step-title">
            <b>{title}</b>
            {(!open || upcoming) && summary && <small>{summary}</small>}
          </span>
          {!upcoming && <span className="step-chev"><Icon n={open ? 'up' : 'down'} size={16} /></span>}
        </button>
        {open && <div className="step-body">{children}</div>}
      </div>
    </li>
  )
}

function ProfileStep({ a, closed }: { a: Application; closed: boolean }) {
  const st = useStore()
  const p = st.profile
  const pct = profilePct(p)
  const ok = pct >= MIN_PROFILE
  const [reading, setReading] = useState(false)
  function upload() {
    setReading(true)
    setTimeout(() => { setReading(false); actions.importCv(DEMO_CV) }, 1200)
  }
  void a
  return (
    <Step icon="user" title="Profiel op orde" hide={closed && !ok} state={ok ? 'done' : 'active'} summary={ok ? `Je profiel is ${pct}% compleet` : `Je profiel is ${pct}% compleet, minimaal ${MIN_PROFILE}% nodig`}>
      <p className="muted small-note">De werkgever beoordeelt je op je profiel. Zorg dat het minimaal {MIN_PROFILE}% compleet is.</p>
      <div className="cv-meter">
        <div className="cv-meter-top"><b>{pct}% compleet</b><small className="muted">minimaal {MIN_PROFILE}%</small></div>
        <div className="bar"><i style={{ width: pct + '%' }} /></div>
      </div>
      <ul className="checklist">
        {profileChecks(p).map(([l, done]) => <li key={l} className={done ? 'done' : ''}><i>{done && <Icon n="check" size={11} />}</i>{l}</li>)}
      </ul>
      {!ok && (
        <div className="btn-row">
          {!p.cv && <button className="btn btn-yellow small" disabled={reading} onClick={upload}><span>{reading ? 'We lezen je cv…' : 'Upload je cv (demo)'}</span></button>}
          <a className="btn btn-ghost small" href={href('/profiel')}><span>Profiel aanvullen</span></a>
        </div>
      )}
    </Step>
  )
}

function SkillsStep({ a, company, closed }: { a: Application; company: string; closed: boolean }) {
  const st = useStore()
  const v = vacancyById(a.vacancyId)!
  const missing = skillsMissing(a, st.profile)
  const done = prepDone(a, st.profile).skills
  const [pick, setPick] = useState<string[]>([])
  const have = st.profile.skills.map((x) => x.toLowerCase())
  const summary = done ? (a.skillsAdded?.length ? `Toegevoegd aan je profiel: ${a.skillsAdded.join(', ')}` : missing.length ? 'Je hebt aangegeven dat je de ontbrekende skills niet hebt' : 'Je profiel heeft alle gevraagde skills') : `${missing.length} van ${v.skills.length} skills staan nog niet in je profiel`
  return (
    <Step icon="spark" title={`Skills die ${company} zoekt`} hide={closed && !done} state={done ? 'done' : 'active'} summary={summary}>
      <p className="muted small-note">Heb je een skill wél maar staat die nog niet in je profiel? Tik hem aan, dan voegen we hem toe. Heb je hem niet? Geen probleem, je kunt gewoon solliciteren.</p>
      <div className="chips">
        {v.skills.map((s) => {
          const has = have.includes(s.toLowerCase())
          return has ? <span key={s} className="chip static ok"><Icon n="check" size={12} /> {s}</span> : <Chip key={s} active={pick.includes(s)} onClick={done ? undefined : () => setPick(pick.includes(s) ? pick.filter((x) => x !== s) : [...pick, s])}>{s}</Chip>
        })}
      </div>
      {!done && <Btn kind="yellow" onClick={() => actions.resolveSkills(a.id, pick)}>{pick.length ? `Voeg ${pick.length} toe aan mijn profiel` : 'Geen van deze, ga verder'}</Btn>}
    </Step>
  )
}

export function Thread({ aid, embedded }: { aid: string; embedded?: boolean }) {
  const st = useStore()
  const now = useNow()
  const a = st.apps.find((x) => x.id === aid)
  const [leaving, setLeaving] = useState(false)
  const ph = a ? phase(a, now) : 'prepare'
  useEffect(() => { if (a) actions.viewApp(a.id) }, [a?.id, ph]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!a) return <div className="pad"><p>Sollicitatie niet gevonden.</p><Btn to="/sollicitaties">Terug</Btn></div>
  const v = vacancyById(a.vacancyId)!
  const s = statusOf(a, st.profile, now)
  const prep = prepDone(a, st.profile)
  const sent = !!a.sentAt
  const closed = isClosed(a)
  const withdrawn = a.outcome?.kind === 'withdrawn'
  const responded = !!a.interestAt && a.interestAt <= now
  const preRejected = a.outcome?.kind === 'rejected' && !a.outcome.afterInterview
  const todo = !closed && (ph === 'prepare' || ph === 'interest')
  const company = v.company
  const qs = screeningFor(v)

  return (
    <>
      {!embedded && <TopBar title={v.title} back="/sollicitaties" />}
      <div className="pad thread">
        {embedded && <h2 className="thread-title">{v.title}</h2>}
        <p className="muted thread-sub">{company} · {v.city} · <a className="link" href={href('/vacature/' + v.id)}>Bekijk vacature</a></p>

        <section className={`status-card ${s.tone}`}>
          <p className="kicker">Status van je sollicitatie</p>
          <h2><span className="status-ico"><Icon n={s.tone === 'sent' || s.tone === 'done' || s.tone === 'hired' ? 'check' : s.tone === 'closed' ? 'x' : s.tone === 'invite' ? 'clock' : 'lock'} size={16} /></span>{s.label}</h2>
          <p>{s.hint}</p>
          {todo && (
            <button className="btn btn-yellow small" onClick={() => document.getElementById('active-step')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
              <span>{ph === 'interest' ? 'Bekijk' : `Nog ${openTasks(a, st.profile)} te gaan, nu afronden`}</span><i className="btn-arrow"><Icon n="arrow" size={14} /></i>
            </button>
          )}
        </section>

        <ol className="timeline">
          <ProfileStep a={a} closed={closed} />
          <Step icon="file" title={`Vragen van ${company}`} hide={closed && !prep.screening} state={prep.screening ? 'done' : 'active'} summary={prep.screening ? 'Beantwoord, inclusief je motivatie' : `${qs.length} vragen, ook je motivatie`}>
            <p className="muted small-note">{company} wil een paar dingen weten die niet in je profiel staan. Je motivatie is een van de vragen.</p>
            <Screening a={a} qs={qs} />
          </Step>
          <SkillsStep a={a} company={company} closed={closed} />

          <Step icon="mail" title="Sollicitatie verzonden" hide={closed && !sent} state={!sent ? 'upcoming' : ph === 'sent' ? 'active' : 'done'} summary={sent ? `Verzonden ${timeAgo(a.sentAt!, now)}` : 'Wordt verzonden zodra bovenstaande punten zijn afgerond'}>
            <p><b>Je sollicitatie is verzonden en {company} kan deze nu beoordelen.</b></p>
            <p>{company} heeft je profiel, je antwoorden en je skills ontvangen.</p>
            {ph === 'sent' && <p className="muted small-note">We laten je weten wanneer {company} reageert. {company} reageert meestal binnen 2 werkdagen.</p>}
          </Step>

          {preRejected ? (
            <Step icon="x" title="Afgewezen" state="fail" summary={a.outcome?.reason}>
              <p><b>{company} heeft besloten niet verder te gaan.</b></p>
              {a.outcome?.reason && <p className="reason">Reden: {a.outcome.reason}</p>}
              <p className="muted small-note">Deze sollicitatie is afgesloten. Er staan genoeg andere vacatures voor je klaar.</p>
              <Btn kind="yellow" to="/feed">Naar Voor jou</Btn>
            </Step>
          ) : (
            <>
              <Step icon="eye" title={`Reactie van ${company}`} hide={closed && !responded} state={!sent || !responded ? 'upcoming' : ph === 'interest' ? 'active' : 'done'} summary={ph === 'interest' ? 'Ze hebben interesse' : responded ? `${company} toonde interesse` : 'Je ziet hier zodra de werkgever reageert'}>
                <p><b>{v.contact} van {company} heeft interesse getoond</b> en zal contact met je opnemen.</p>
                {ph === 'interest' && (
                  <>
                    <p className="muted small-note">Alvast een moment voor een kennismaking voorstellen? Dan staat het vast.</p>
                    <div className="slots">
                      {SLOTS.map((sl) => <button key={sl} className="slot" onClick={() => actions.pickSlot(a.id, sl)}><Icon n="clock" size={16} /> {sl}</button>)}
                    </div>
                  </>
                )}
              </Step>
              <Step icon="clock" title="Gesprek" hide={closed && !a.slot} state={!a.slot ? 'upcoming' : closed ? 'done' : 'active'} summary={a.slot ? `${a.slot} bij ${company}` : 'Hier zie je je gesprek zodra het gepland is'}>
                <p><b>{a.slot}</b> bij {company} in {v.city}. Vraag bij de ingang naar {v.contact.split(' ')[0]}. Na het gesprek hoor je hier of ze met je verder willen.</p>
              </Step>
              <Step
                icon="check"
                hide={a.outcome?.kind === 'withdrawn'}
                title={a.outcome?.kind === 'hired' ? 'Aangenomen' : a.outcome?.kind === 'rejected' ? 'Afgewezen na gesprek' : 'Besluit'}
                state={a.outcome?.kind === 'hired' ? 'success' : a.outcome?.kind === 'rejected' ? 'fail' : 'upcoming'}
                summary={a.outcome?.kind === 'rejected' ? a.outcome.reason : a.outcome?.kind === 'hired' ? 'Gefeliciteerd!' : 'Aangenomen of afgewezen: dat lees je hier'}
              >
                {a.outcome?.kind === 'hired' ? (
                  <>
                    <p><b>Gefeliciteerd! {company} wil je aannemen.</b> {v.contact.split(' ')[0]} neemt contact met je op over de laatste afspraken. Deze sollicitatie is afgerond.</p>
                  </>
                ) : (
                  <>
                    <p><b>Helaas, {company} kiest niet voor jou.</b></p>
                    {a.outcome?.reason && <p className="reason">Reden: {a.outcome.reason}</p>}
                    <p className="muted small-note">Deze sollicitatie is afgesloten. Dank voor je tijd, op naar de volgende.</p>
                    <Btn kind="yellow" to="/feed">Naar Voor jou</Btn>
                  </>
                )}
              </Step>
            </>
          )}
          {withdrawn && (
            <Step icon="x" title="Sollicitatie afgebroken" state="fail" summary={a.outcome?.reason}>
              <p><b>Je hebt deze sollicitatie afgebroken.</b></p>
              {a.outcome?.reason && <p className="reason">Jouw reden: {a.outcome.reason}</p>}
              <p className="muted small-note">{sent ? `${company} is hiervan op de hoogte gesteld. ` : ''}Deze sollicitatie is afgesloten.</p>
              <Btn kind="yellow" to="/feed">Naar Voor jou</Btn>
            </Step>
          )}
        </ol>
        {!closed && (
          <p className="withdraw-row"><button className="link danger-link" onClick={() => setLeaving(true)}>Sollicitatie afbreken</button></p>
        )}
        <WithdrawModal open={leaving} onClose={() => setLeaving(false)} a={a} company={company} sent={sent} />
      </div>
    </>
  )
}

export function Applications({ route }: { route: Route }) {
  const desktop = useDesktop()
  const st = useStore()
  const now = useNow()
  const aid = route.segs[1]
  if (!desktop) return aid ? <Thread aid={aid} /> : <ApplicationList />
  const sorted = [...st.apps].sort((x, y) => activity(y) - activity(x))
  const first = sorted.find((a) => !isClosed(a) && needsAction(a, now)) ?? sorted[0]
  const current = aid ?? first?.id
  return (
    <div className="split">
      <section className="split-list"><ApplicationList selected={current} /></section>
      <section className="split-detail">{current ? <Thread key={current} aid={current} embedded /> : <div className="split-empty">Hier volg je de status van je sollicitaties</div>}</section>
    </div>
  )
}

function WithdrawModal({ open, onClose, a, company, sent }: { open: boolean; onClose: () => void; a: Application; company: string; sent: boolean }) {
  const reasons = sent ? WITHDRAW_REASONS.after : WITHDRAW_REASONS.before
  const [reason, setReason] = useState('')
  const [other, setOther] = useState('')
  const final = reason === 'Anders' ? other.trim() : reason
  const ok = !!reason && !!final
  return (
    <Modal open={open} onClose={onClose} title="Sollicitatie afbreken">
      <p className="muted small-note">{sent ? `${company} heeft je sollicitatie al ontvangen en wordt hiervan op de hoogte gesteld.` : `Je sollicitatie is nog niet verzonden, ${company} merkt hier niets van.`} Waarom wil je stoppen?</p>
      <div className="reasons" role="radiogroup" aria-label="Reden">
        {reasons.map((r) => (
          <button key={r} role="radio" aria-checked={reason === r} className={`reason-opt${reason === r ? ' on' : ''}`} onClick={() => setReason(r)}><i />{r}</button>
        ))}
      </div>
      {reason === 'Anders' && <textarea rows={3} value={other} onChange={(e) => setOther(e.target.value)} placeholder="Wat is je reden?" autoFocus />}
      <div className="btn-row">
        <Btn kind="primary" disabled={!ok} onClick={() => { actions.withdraw(a.id, final); onClose() }}>Sollicitatie afbreken</Btn>
        <button className="link" onClick={onClose}>Toch doorgaan</button>
      </div>
      {!ok && <p className="muted small-note">Kies een reden om door te gaan.</p>}
    </Modal>
  )
}
