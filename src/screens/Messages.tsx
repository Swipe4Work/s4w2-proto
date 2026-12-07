import { useEffect, useRef, useState } from 'react'
import { initials, vacancyById } from '../data'
import { type Route } from '../router'
import { type Application, type Msg, STAGES, actions, delivered, needsAction, stage, unreadCount, useNow, useStore } from '../store'
import { Btn, Chip, Icon, TopBar, timeAgo, useDesktop } from '../ui'

export function MessageList({ selected }: { selected?: string }) {
  const st = useStore()
  const now = useNow()
  const apps = [...st.apps].sort((a, b) => (delivered(b, now).at(-1)?.at ?? 0) - (delivered(a, now).at(-1)?.at ?? 0))

  return (
    <>
      <TopBar title="Berichten" />
      <div className="pad">
        {apps.length === 0 ? (
          <div className="empty">
            <span className="empty-emoji">✉️</span>
            <h3>Nog geen berichten</h3>
            <p>Zodra je solliciteert, krijg je hier berichten van de werkgever en van ons. Geen chat, maar echte berichten waar je rustig op kunt reageren.</p>
            <Btn kind="yellow" to="/feed">Vacatures bekijken</Btn>
          </div>
        ) : (
          <div className="list">
            {apps.map((a) => {
              const v = vacancyById(a.vacancyId)!
              const d = delivered(a, now)
              const last = d.at(-1)
              const unread = unreadCount(a, now)
              const act = needsAction(a, now)
              return (
                <a key={a.id} className={`thread-row${unread ? ' unread' : ''}${a.id === selected ? ' sel' : ''}`} href={`#/berichten/${a.id}`}>
                  <span className="avatar">{initials(v.company)}</span>
                  <span className="thread-main">
                    <span className="thread-top">
                      <b>{v.title}</b>
                      <small>{last ? timeAgo(last.at, now) : ''}</small>
                    </span>
                    <small className="muted">{v.company}</small>
                    <span className="preview">{last?.subject ? `${last.subject}: ` : ''}{last?.body.replace(/\n+/g, ' ')}</span>
                    <span className="thread-tags">
                      <i className="stage-pill">{STAGES[stage(a, now)]}</i>
                      {act && <i className="action-pill">Actie nodig</i>}
                    </span>
                  </span>
                  {unread > 0 && <span className="dot">{unread}</span>}
                </a>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}

function Stepper({ a, now }: { a: Application; now: number }) {
  const s = stage(a, now)
  return (
    <ol className="stepper">
      {STAGES.map((l, i) => (
        <li key={l} className={i < s ? 'done' : i === s ? 'now' : ''}>
          <i>{i < s ? <Icon n="check" size={12} /> : i + 1}</i>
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
      {!m.done && <Btn kind="yellow" disabled={!complete} onClick={() => actions.answerScreening(a.id, m.id, ans)}>Antwoorden versturen</Btn>}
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

function Message({ a, m, now }: { a: Application; m: Msg; now: number }) {
  const v = vacancyById(a.vacancyId)!
  const cls = m.from === 'me' ? 'me' : m.from === 'system' ? 'sys' : 'emp'
  return (
    <article className={`msg ${cls}${m.read === false ? ' new' : ''}`}>
      <header>
        <span className="avatar sm">{m.from === 'me' ? 'JIJ' : m.from === 'system' ? 'S4W' : initials(v.company)}</span>
        <span>
          <b>{m.who}</b>
          <small>{timeAgo(m.at, now)}</small>
        </span>
      </header>
      {m.subject && <h3>{m.subject}</h3>}
      <p className="body">{m.body}</p>
      {m.kind === 'screening' && <Screening a={a} m={m} />}
      {m.kind === 'skills' && <SkillsPicker a={a} m={m} />}
      {m.kind === 'invite' && <Slots a={a} m={m} />}
    </article>
  )
}

export function Thread({ aid, embedded }: { aid: string; embedded?: boolean }) {
  const st = useStore()
  const now = useNow()
  const a = st.apps.find((x) => x.id === aid)
  const [text, setText] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const count = a ? delivered(a, now).length : 0

  useEffect(() => { if (a) actions.markRead(a.id) }, [a?.id, count]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [count])

  if (!a) return <div className="pad"><p>Gesprek niet gevonden.</p><Btn to="/berichten">Terug</Btn></div>
  const v = vacancyById(a.vacancyId)!
  const d = delivered(a, now)
  const pending = a.thread.some((m) => m.at > now && m.from !== 'me')
  const open = d.filter((m) => !m.done && (m.kind === 'screening' || m.kind === 'skills')).length

  return (
    <>
      {!embedded && <TopBar title={v.title} back="/berichten" />}
      <div className="pad thread">
        {embedded && <h2 className="thread-title">{v.title}</h2>}
        <p className="muted center">{v.company} · {v.city}</p>
        <Stepper a={a} now={now} />
        {stage(a, now) <= 1 && (
          <div className="banner">
            <Icon n="lock" size={16} />
            <span>{open > 0 ? `${v.company} ziet je sollicitatie pas als je nog ${open} ${open === 1 ? 'onderdeel' : 'onderdelen'} hebt afgerond. Zo hoeven zij niets na te vragen.` : 'Bijna klaar. We ronden je sollicitatie af.'}</span>
          </div>
        )}
        <div className="messages">
          {d.map((m) => <Message key={m.id} a={a} m={m} now={now} />)}
          {pending && <p className="typing"><span /><span /><span /> Er komt nog een bericht binnen…</p>}
          <div ref={end} />
        </div>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { actions.reply(a.id, text.trim()); setText('') } }}>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Reageer richting ${v.company}…`} />
          <button className="btn btn-primary small" disabled={!text.trim()}><span>Verstuur</span><i className="btn-arrow"><Icon n="arrow" size={14} /></i></button>
        </form>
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
  const sorted = [...st.apps].sort((a, b) => (delivered(b, now).at(-1)?.at ?? 0) - (delivered(a, now).at(-1)?.at ?? 0))
  const current = aid ?? sorted[0]?.id
  return (
    <div className="split">
      <section className="split-list"><MessageList selected={current} /></section>
      <section className="split-detail">{current ? <Thread key={current} aid={current} embedded /> : <div className="split-empty">Hier verschijnen je berichten zodra je solliciteert</div>}</section>
    </div>
  )
}
