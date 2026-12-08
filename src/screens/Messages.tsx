import { useEffect, useState } from 'react'
import { initials, vacancyById } from '../data'
import { type Route } from '../router'
import { type Application, type Msg, STAGES, actions, delivered, openTasks, stage, statusOf, unreadCount, useNow, useStore } from '../store'
import { Btn, Chip, Icon, TopBar, timeAgo, useDesktop } from '../ui'
import { AccountNudge } from './ProfileBuilder'

const byLast = (now: number) => (a: Application, b: Application) => (delivered(b, now).at(-1)?.at ?? 0) - (delivered(a, now).at(-1)?.at ?? 0)

function AppCard({ a, now, selected }: { a: Application; now: number; selected: boolean }) {
  const v = vacancyById(a.vacancyId)!
  const s = statusOf(a, now)
  const unread = unreadCount(a, now)
  const last = delivered(a, now).at(-1)
  const todo = s.tone === 'todo' || s.tone === 'invite'
  const sNow = stage(a, now)
  return (
    <a className={`app-card ${s.tone}${selected ? ' sel' : ''}`} href={`#/berichten/${a.id}`}>
      <span className="ac-top">
        <span className="avatar">{initials(v.company)}</span>
        <span className="ac-title"><b>{v.title}</b><small className="muted">{v.company}</small></span>
        {unread > 0 && <span className="dot static">{unread}</span>}
      </span>
      <span className={`status-pill ${s.tone}`}><i />{s.label}</span>
      <span className="ac-hint">{s.hint}</span>
      <span className="mini-steps" aria-hidden>{STAGES.map((l, i) => <i key={l} className={i < (sNow === 1 ? 2 : 4) ? 'on' : ''} />)}</span>
      <span className="ac-foot">
        <small className="muted">{last ? `Laatste bericht ${timeAgo(last.at, now)}` : ''}</small>
        {todo && <span className="ac-cta">{s.tone === 'invite' ? 'Moment kiezen' : 'Nu afronden'} <Icon n="arrow" size={14} /></span>}
      </span>
    </a>
  )
}

export function MessageList({ selected }: { selected?: string }) {
  const st = useStore()
  const now = useNow()
  const apps = [...st.apps].sort(byLast(now))
  const todo = apps.filter((a) => ['todo', 'invite'].includes(statusOf(a, now).tone))
  const rest = apps.filter((a) => !todo.includes(a))

  return (
    <>
      <TopBar title="Berichten" />
      <div className="pad">
        {!st.profile.created && (
          <AccountNudge title="Maak een account om te solliciteren">
            Sollicitaties en berichten horen bij een account. Zo volg je alles op één plek en kun je op elk apparaat verder waar je gebleven was.
          </AccountNudge>
        )}
        {apps.length === 0 ? (
          <div className="empty">
            <span className="empty-emoji">✉️</span>
            <h3>Nog geen sollicitaties</h3>
            <p>Solliciteer op een vacature en je volgt hier de status. Je ziet precies wat er nog van jou verwacht wordt en wanneer je sollicitatie bij de werkgever ligt.</p>
            <Btn kind="yellow" to="/feed">Naar Voor jou</Btn>
          </div>
        ) : (
          <>
            {todo.length > 0 && (
              <>
                <h2 className="group-h todo"><i className="dot static">{todo.length}</i> Actie nodig</h2>
                <div className="list">{todo.map((a) => <AppCard key={a.id} a={a} now={now} selected={a.id === selected} />)}</div>
              </>
            )}
            {rest.length > 0 && (
              <>
                <h2 className="group-h">{todo.length ? 'Verder' : 'Je sollicitaties'}</h2>
                <div className="list">{rest.map((a) => <AppCard key={a.id} a={a} now={now} selected={a.id === selected} />)}</div>
              </>
            )}
          </>
        )}
      </div>
    </>
  )
}

function Stepper({ a, now }: { a: Application; now: number }) {
  const s = stage(a, now)
  const nowIdx = s === 1 ? 1 : 3
  return (
    <ol className="stepper">
      {STAGES.map((l, i) => (
        <li key={l} className={i < nowIdx ? 'done' : i === nowIdx ? 'now' : ''}>
          <i>{i < nowIdx ? <Icon n="check" size={12} /> : i + 1}</i>
          <span>{l}</span>
        </li>
      ))}
    </ol>
  )
}

function Screening({ a, m }: { a: Application; m: Msg }) {
  const [ans, setAns] = useState<Record<string, string>>(m.answers ?? {})
  const qs = m.questions ?? []
  const complete = qs.every((q) => (ans[q.id] ?? '').trim())
  const set = (id: string, v: string) => !m.done && setAns((a) => ({ ...a, [id]: v }))
  return (
    <div className="inline-form">
      {qs.map((q, i) => (
        <div key={q.id} className="q">
          <p><b>{i + 1}.</b> {q.q}</p>
          {q.type === 'yesno' && <div className="chips">{['Ja', 'Nee'].map((o) => <Chip key={o} active={ans[q.id] === o} onClick={m.done ? undefined : () => set(q.id, o)}>{o}</Chip>)}</div>}
          {q.type === 'choice' && <div className="chips">{q.options!.map((o) => <Chip key={o} active={ans[q.id] === o} onClick={m.done ? undefined : () => set(q.id, o)}>{o}</Chip>)}</div>}
          {q.type === 'text' && <textarea rows={2} value={ans[q.id] ?? ''} readOnly={m.done} onChange={(e) => set(q.id, e.target.value)} placeholder="Typ je antwoord…" />}
        </div>
      ))}
      {!m.done && <Btn kind="yellow" disabled={!complete} onClick={() => actions.answerScreening(a.id, m.id, ans)}>Antwoorden opslaan</Btn>}
      {!m.done && !complete && <p className="muted small-note">Beantwoord alle vragen om verder te gaan.</p>}
      {m.done && <p className="done-note"><Icon n="check" size={14} /> Beantwoord</p>}
    </div>
  )
}

function SkillsPicker({ a, m }: { a: Application; m: Msg }) {
  const [pick, setPick] = useState<string[]>([])
  const have = useStore().profile.skills
  const missing = m.missing ?? []
  return (
    <div className="inline-form">
      <p className="muted small-note">Tik aan welke je wél hebt:</p>
      <div className="chips">
        {missing.map((s) => {
          const added = m.done ? (m.answers?.added ?? '').split(', ').includes(s) : false
          return <Chip key={s} active={m.done ? added : pick.includes(s)} onClick={m.done ? undefined : () => setPick(pick.includes(s) ? pick.filter((x) => x !== s) : [...pick, s])}>{s}</Chip>
        })}
      </div>
      {!m.done && (
        <>
          <p className="muted small-note">Je hebt al: {have.length ? have.join(', ') : 'nog geen skills'}.</p>
          <Btn kind="yellow" onClick={() => actions.resolveSkills(a.id, m.id, pick)}>{pick.length ? `Voeg ${pick.length} toe aan mijn profiel` : 'Geen van deze, ga verder'}</Btn>
        </>
      )}
      {m.done && <p className="done-note"><Icon n="check" size={14} /> Afgerond</p>}
    </div>
  )
}

function Slots({ a, m }: { a: Application; m: Msg }) {
  return (
    <div className="inline-form">
      <div className="slots">
        {m.slots!.map((s) => (
          <button key={s} className={`slot${m.chosen === s ? ' on' : ''}`} disabled={m.done} onClick={() => actions.pickSlot(a.id, m.id, s)}>
            <Icon n="clock" size={16} /> {s}
          </button>
        ))}
      </div>
      {m.done && <p className="done-note"><Icon n="check" size={14} /> Gekozen: {m.chosen}</p>}
    </div>
  )
}

/** Eén blok in de tijdlijn: een melding, een formulier of een bericht. */
function Block({ a, m, now, firstOpen }: { a: Application; m: Msg; now: number; firstOpen: boolean }) {
  const v = vacancyById(a.vacancyId)!
  const form = m.kind === 'screening' || m.kind === 'skills' || m.kind === 'invite'
  const open = form && !m.done
  const type = form ? (open ? 'Actie nodig' : 'Afgerond') : m.from === 'employer' ? `Bericht van ${v.company}` : m.from === 'system' ? 'Melding' : 'Van jou'
  const ico = form ? (m.kind === 'invite' ? 'clock' : 'file') : m.from === 'employer' ? 'mail' : m.from === 'system' ? 'bell' : 'check'
  const mine = m.from === 'me'
  return (
    <li className={`tl-item ${form ? 'form' : m.from}${open ? ' open' : ''}${m.read === false ? ' new' : ''}`} id={firstOpen ? 'open-task' : undefined}>
      <i className="tl-dot"><Icon n={ico} size={14} /></i>
      <div className="tl-card">
        <p className="tl-meta"><span className="tl-type">{type}</span><small>{timeAgo(m.at, now)}</small></p>
        {m.subject && <h3>{m.subject}</h3>}
        {(!mine || !m.subject) && <p className="body">{m.body}</p>}
        {mine && m.subject && <p className="body muted">{m.body}</p>}
        {m.kind === 'screening' && <Screening a={a} m={m} />}
        {m.kind === 'skills' && <SkillsPicker a={a} m={m} />}
        {m.kind === 'invite' && <Slots a={a} m={m} />}
      </div>
    </li>
  )
}

export function Thread({ aid, embedded }: { aid: string; embedded?: boolean }) {
  const st = useStore()
  const now = useNow()
  const a = st.apps.find((x) => x.id === aid)
  const [text, setText] = useState('')
  const [writing, setWriting] = useState(false)
  const count = a ? delivered(a, now).length : 0

  useEffect(() => { if (a) actions.markRead(a.id) }, [a?.id, count]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!a) return <div className="pad"><p>Sollicitatie niet gevonden.</p><Btn to="/berichten">Terug</Btn></div>
  const v = vacancyById(a.vacancyId)!
  const d = delivered(a, now)
  const pending = a.thread.some((m) => m.at > now && m.from !== 'me')
  const s = statusOf(a, now)
  const open = openTasks(a, now)
  const firstOpenId = d.find((m) => !m.done && ['screening', 'skills', 'invite'].includes(m.kind))?.id
  const todo = s.tone === 'todo' || s.tone === 'invite'

  return (
    <>
      {!embedded && <TopBar title={v.title} back="/berichten" />}
      <div className="pad thread">
        {embedded && <h2 className="thread-title">{v.title}</h2>}
        <p className="muted thread-sub">{v.company} · {v.city}</p>

        <section className={`status-card ${s.tone}`}>
          <p className="kicker">Status van je sollicitatie</p>
          <h2><span className="status-ico"><Icon n={s.tone === 'sent' || s.tone === 'done' ? 'check' : s.tone === 'invite' ? 'clock' : 'lock'} size={16} /></span>{s.label}</h2>
          <p>{s.hint}</p>
          <Stepper a={a} now={now} />
          {todo && firstOpenId && (
            <button className="btn btn-yellow small" onClick={() => document.getElementById('open-task')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>
              <span>{s.tone === 'invite' ? 'Kies een moment' : open > 0 ? `Nog ${open} te gaan, nu afronden` : 'Nu afronden'}</span><i className="btn-arrow"><Icon n="arrow" size={14} /></i>
            </button>
          )}
        </section>

        <ol className="timeline">
          {d.map((m) => <Block key={m.id} a={a} m={m} now={now} firstOpen={m.id === firstOpenId} />)}
          {pending && (
            <li className="tl-item pending">
              <i className="tl-dot"><span className="spinner tiny" /></i>
              <div className="tl-card skeleton"><p className="muted">Er komt nog een melding binnen…</p></div>
            </li>
          )}
          <li className="tl-item compose"> 
            <i className="tl-dot"><Icon n="plus" size={14} /></i>
            <div className="tl-card">
              {!writing ? (
                <button className="link" onClick={() => setWriting(true)}>Iets toevoegen of vragen aan {v.company}</button>
              ) : (
                <form className="inline-form" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { actions.reply(a.id, text.trim()); setText(''); setWriting(false) } }}>
                  <textarea autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Je bericht aan ${v.company}…`} />
                  <div className="btn-row">
                    <button className="btn btn-primary small" disabled={!text.trim()}><span>Versturen</span><i className="btn-arrow"><Icon n="arrow" size={14} /></i></button>
                    <button type="button" className="link" onClick={() => setWriting(false)}>Annuleren</button>
                  </div>
                </form>
              )}
            </div>
          </li>
        </ol>
      </div>
    </>
  )
}

export function Messages({ route }: { route: Route }) {
  const desktop = useDesktop()
  const st = useStore()
  const now = useNow()
  const aid = route.segs[1]
  if (!desktop) return aid ? <Thread aid={aid} /> : <MessageList />
  const sorted = [...st.apps].sort(byLast(now))
  const current = aid ?? sorted[0]?.id
  return (
    <div className="split">
      <section className="split-list"><MessageList selected={current} /></section>
      <section className="split-detail">{current ? <Thread key={current} aid={current} embedded /> : <div className="split-empty">Hier volg je de status van je sollicitaties</div>}</section>
    </div>
  )
}
