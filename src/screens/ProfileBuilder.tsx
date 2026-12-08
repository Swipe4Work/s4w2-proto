import { useState } from 'react'
import { suggestSkills } from '../data'
import { DEMO_CV, actions, useStore } from '../store'
import { Btn, Chip, Icon, Modal, toast } from '../ui'

/** Profiel aanmaken "wanneer het pas echt nodig is": naam, e-mail en skills. */
export function ProfileBuilder({ onDone, cta }: { onDone: () => void; cta: string }) {
  const st = useStore()
  const p = st.profile
  const active = st.profiles.find((x) => x.id === st.activeProfileId)
  const [name, setName] = useState(p.name || p.cv?.name || '')
  const [email, setEmail] = useState(p.email || p.cv?.email || '')
  const [skills, setSkills] = useState<string[]>(p.skills)
  const [draft, setDraft] = useState('')
  const [reading, setReading] = useState(false)
  const [pw, setPw] = useState('')
  const [agree, setAgree] = useState(false)
  const isNew = !p.created

  const suggestions = suggestSkills(active?.prefs.functie ?? '', skills)
  const add = (s: string) => {
    const t = s.trim()
    if (t && !skills.includes(t)) setSkills([...skills, t])
  }
  const valid = name.trim().length > 1 && /\S+@\S+\.\S+/.test(email) && (!isNew || (pw.length >= 8 && agree))

  function importCv() {
    setReading(true)
    setTimeout(() => {
      setReading(false)
      setName(DEMO_CV.name)
      setEmail(DEMO_CV.email)
      setSkills([...new Set([...skills, ...DEMO_CV.skills])])
      actions.importCv(DEMO_CV)
    }, 1200)
  }
  function save() {
    actions.patchProfile({ created: true, name: name.trim(), email: email.trim(), skills })
    onDone()
  }

  return (
    <div className="builder">
      {!p.cv ? (
        <button className="drop slim" onClick={importCv} disabled={reading}>
          {reading ? <span className="spinner" /> : <Icon n="file" size={22} />}
          <span><b>{reading ? 'We lezen je cv…' : 'Upload je cv'}</b><small>Scheelt typen: naam, e-mail en skills vullen we in (demo)</small></span>
        </button>
      ) : (
        <div className="banner ok"><Icon n="check" size={16} /><span>Ingelezen uit <b>{p.cv.file}</b>. Controleer even of het klopt.</span></div>
      )}

      <label className="field"><span>Naam</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Voor- en achternaam" autoComplete="name" /></label>
      <label className="field"><span>E-mailadres</span><input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jij@voorbeeld.nl" type="email" autoComplete="email" /></label>

      {isNew && (
        <>
          <PasswordField value={pw} onChange={setPw} />
          <TermsCheck checked={agree} onChange={setAgree} />
        </>
      )}

      <div className="field">
        <span>Jouw skills</span>
        <div className="chips">
          {skills.map((s) => <Chip key={s} active onClick={() => setSkills(skills.filter((x) => x !== s))}>{s} <Icon n="x" size={12} /></Chip>)}
          {skills.length === 0 && <span className="muted">Nog geen skills toegevoegd</span>}
        </div>
        <form className="add-row" onSubmit={(e) => { e.preventDefault(); add(draft); setDraft('') }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Skill toevoegen…" />
          <button className="icon-btn" aria-label="Toevoegen" type="submit"><Icon n="plus" /></button>
        </form>
      </div>

      {suggestions.length > 0 && (
        <div className="field">
          <span className="ai"><Icon n="spark" size={14} /> Suggesties voor jouw zoekopdracht</span>
          <div className="chips">{suggestions.map((s) => <Chip key={s} onClick={() => add(s)}>+ {s}</Chip>)}</div>
        </div>
      )}

      <Btn full kind="yellow" disabled={!valid} onClick={save}>{cta}</Btn>
      {!valid && <p className="muted small-note center">{isNew ? 'Vul je naam, e-mailadres en een wachtwoord van minimaal 8 tekens in.' : 'Vul je naam en een geldig e-mailadres in.'}</p>}
    </div>
  )
}

export function PasswordField({ value, onChange, label = 'Wachtwoord', hint = 'Minimaal 8 tekens', autoComplete = 'new-password' }: { value: string; onChange: (v: string) => void; label?: string; hint?: string | null; autoComplete?: string }) {
  const [show, setShow] = useState(false)
  return (
    <label className="field">
      <span>{label}{hint && <em> · {hint}</em>}</span>
      <span className="pw">
        <input value={value} onChange={(e) => onChange(e.target.value)} type={show ? 'text' : 'password'} autoComplete={autoComplete} placeholder="••••••••" />
        <button type="button" className="link" onClick={() => setShow(!show)}>{show ? 'Verberg' : 'Toon'}</button>
      </span>
    </label>
  )
}

export function TermsCheck({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="terms">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i className="box"><Icon n="check" size={12} /></i>
      <span>Ik ga akkoord met de voorwaarden en het privacybeleid. Werkgevers zien mijn gegevens pas als ik solliciteer.</span>
    </label>
  )
}

/** Inloggen of account maken met zo min mogelijk gegevens (gesimuleerd). */
export function AuthForm({ onDone, start = 'register', cta = 'Doorgaan' }: { onDone: () => void; start?: 'register' | 'login'; cta?: string }) {
  const [mode, setMode] = useState(start)
  const [who, setWho] = useState('')
  const [pw, setPw] = useState('')
  const okWho = /\S+@\S+\.\S+/.test(who) || who.replace(/\D/g, '').length >= 9
  const valid = okWho && (mode === 'login' ? pw.length > 0 : pw.length >= 8)
  function submit() {
    if (!valid) return
    actions.signup(who)
    onDone()
  }
  function social(who: string) {
    actions.signup(DEMO_CV.email.replace('example.nl', who.toLowerCase() + '.example'), DEMO_CV.name)
    onDone()
  }
  return (
    <div className="auth">
      <div className="social">
        {['Google', 'LinkedIn'].map((w) => <button key={w} className="social-btn" onClick={() => social(w)}><i>{w[0]}</i>Doorgaan met {w}</button>)}
      </div>
      <p className="or"><span>of met e-mailadres of telefoonnummer</span></p>
      <form onSubmit={(e) => { e.preventDefault(); submit() }}>
        <label className="field"><span>E-mailadres of telefoonnummer</span><input value={who} onChange={(e) => setWho(e.target.value)} placeholder="jij@voorbeeld.nl of 06 12 34 56 78" autoComplete="username" /></label>
        <PasswordField value={pw} onChange={setPw} hint={mode === 'register' ? 'Minimaal 8 tekens' : null} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        <Btn full kind="primary" disabled={!valid} onClick={submit}>{mode === 'login' ? 'Inloggen' : cta}</Btn>
      </form>
      <p className="muted small-note center">
        {mode === 'register'
          ? <>Door verder te gaan ga je akkoord met de voorwaarden en het privacybeleid. Heb je al een account? <button className="link" onClick={() => setMode('login')}>Inloggen</button></>
          : <>Nog geen account? <button className="link" onClick={() => setMode('register')}>Account maken</button></>}
      </p>
      <p className="muted small-note center">Demo: er is geen echte server, elk wachtwoord werkt.</p>
    </div>
  )
}

/** Popup om je account aan te maken, in te loggen of je gegevens aan te passen. */
export function AccountModal({ open, onClose, onDone, title = 'Maak je account aan', intro, cta = 'Doorgaan', start }: { open: boolean; onClose: () => void; onDone: () => void; title?: string; intro?: string; cta?: string; start?: 'register' | 'login' }) {
  const created = useStore().profile.created
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {intro && <p className="muted small-note">{intro}</p>}
      {created
        ? <ProfileBuilder cta={cta} onDone={() => { onDone(); onClose() }} />
        : <AuthForm start={start} cta={cta} onDone={() => { onDone(); onClose() }} />}
    </Modal>
  )
}

/** Zachte aansporing om een account te maken, met uitleg waarom (lokaal opslaan is kwetsbaar). */
export function AccountNudge({ title, children, compact }: { title: string; children: React.ReactNode; compact?: boolean }) {
  const created = useStore().profile.created
  const [mode, setMode] = useState<'register' | 'login' | null>(null)
  if (created) return null
  return (
    <>
      <aside className={`nudge-account${compact ? ' compact' : ''}`}>
        <span className="na-ico"><Icon n="lock" size={20} /></span>
        <div className="na-text">
          <h3>{title}</h3>
          <p>{children}</p>
        </div>
        <div className="na-btns">
          <button className="btn btn-primary small" onClick={() => setMode('register')}><span>Account maken</span><i className="btn-arrow"><Icon n="arrow" size={14} /></i></button>
          <button className="link" onClick={() => setMode('login')}>Inloggen</button>
        </div>
      </aside>
      <AccountModal open={!!mode} start={mode ?? 'register'} onClose={() => setMode(null)} onDone={() => toast('Welkom bij Swipe4Work')} title={mode === 'login' ? 'Inloggen' : 'Maak je account aan'} />
    </>
  )
}
