import { useState } from 'react'
import { suggestSkills } from '../data'
import { actions, useStore } from '../store'
import { Btn, Chip, Icon, Modal } from '../ui'
import { DEMO_CV } from './Onboarding'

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

  const suggestions = suggestSkills(active?.prefs.functie ?? '', skills)
  const add = (s: string) => {
    const t = s.trim()
    if (t && !skills.includes(t)) setSkills([...skills, t])
  }
  const valid = name.trim().length > 1 && /\S+@\S+\.\S+/.test(email)

  function importCv() {
    setReading(true)
    setTimeout(() => {
      setReading(false)
      setName(DEMO_CV.name)
      setEmail(DEMO_CV.email)
      setSkills([...new Set([...skills, ...DEMO_CV.skills])])
      actions.patchProfile({ cv: DEMO_CV })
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
      {!valid && <p className="muted small-note center">Vul je naam en een geldig e-mailadres in om verder te gaan.</p>}
    </div>
  )
}

/** Popup om je profiel aan te maken of aan te passen. */
export function AccountModal({ open, onClose, onDone, title = 'Maak je profiel aan', intro, cta = 'Profiel opslaan' }: { open: boolean; onClose: () => void; onDone: () => void; title?: string; intro?: string; cta?: string }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {intro && <p className="muted small-note">{intro}</p>}
      <ProfileBuilder cta={cta} onDone={() => { onDone(); onClose() }} />
    </Modal>
  )
}
