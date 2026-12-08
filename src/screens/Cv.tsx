import { type ReactNode, useState } from 'react'
import { type Edu, type Job, type Taal, DEMO_CV, actions, useStore } from '../store'
import { Btn, Chip, Icon, Modal, toast } from '../ui'
import { AccountModal } from './ProfileBuilder'

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const period = (van: string, tot: string) => [van, tot].filter(Boolean).join(' – ')

function Section({ title, icon, onAdd, addLabel, children }: { title: string; icon: string; onAdd?: () => void; addLabel?: string; children: ReactNode }) {
  return (
    <section className="card cv-sec">
      <div className="cv-sec-head">
        <h3><Icon n={icon} size={18} /> {title}</h3>
        {onAdd && <button className="edit-btn" onClick={onAdd}><Icon n={addLabel === 'Bewerken' ? 'edit' : 'plus'} size={15} /> {addLabel ?? 'Toevoegen'}</button>}
      </div>
      {children}
    </section>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="muted cv-empty">{children}</p>
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

function JobModal({ job, onClose }: { job: Job | null; onClose: () => void }) {
  const p = useStore().profile
  const [j, setJ] = useState<Job>(job ?? { id: uid(), functie: '', bedrijf: '', plaats: '', van: '', tot: '', omschrijving: '' })
  const set = (k: keyof Job) => (e: { target: { value: string } }) => setJ({ ...j, [k]: e.target.value })
  const save = () => {
    actions.patchProfile({ werk: job ? p.werk.map((x) => (x.id === j.id ? j : x)) : [j, ...p.werk] })
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={job ? 'Functie bewerken' : 'Functie toevoegen'}>
      <Field label="Functie"><input value={j.functie} onChange={set('functie')} placeholder="Bijvoorbeeld marketing medewerker" /></Field>
      <Field label="Werkgever"><input value={j.bedrijf} onChange={set('bedrijf')} placeholder="Bedrijfsnaam" /></Field>
      <Field label="Plaats"><input value={j.plaats} onChange={set('plaats')} placeholder="Groningen" /></Field>
      <div className="two">
        <Field label="Van (jaar)"><input value={j.van} onChange={set('van')} placeholder="2021" inputMode="numeric" /></Field>
        <Field label="Tot (jaar of nu)"><input value={j.tot} onChange={set('tot')} placeholder="nu" /></Field>
      </div>
      <Field label="Wat deed je?"><textarea rows={4} value={j.omschrijving} onChange={set('omschrijving')} placeholder="Een paar zinnen over je taken en resultaten" /></Field>
      <Btn full kind="yellow" disabled={!j.functie.trim() || !j.bedrijf.trim()} onClick={save}>Opslaan</Btn>
    </Modal>
  )
}

function EduModal({ edu, onClose }: { edu: Edu | null; onClose: () => void }) {
  const p = useStore().profile
  const [e, setE] = useState<Edu>(edu ?? { id: uid(), opleiding: '', instelling: '', van: '', tot: '', diploma: true })
  const set = (k: keyof Edu) => (ev: { target: { value: string } }) => setE({ ...e, [k]: ev.target.value })
  const save = () => {
    actions.patchProfile({ opleidingen: edu ? p.opleidingen.map((x) => (x.id === e.id ? e : x)) : [e, ...p.opleidingen] })
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={edu ? 'Opleiding bewerken' : 'Opleiding toevoegen'}>
      <Field label="Opleiding"><input value={e.opleiding} onChange={set('opleiding')} placeholder="Bijvoorbeeld HBO Communicatie" /></Field>
      <Field label="School of instelling"><input value={e.instelling} onChange={set('instelling')} placeholder="Hanzehogeschool Groningen" /></Field>
      <div className="two">
        <Field label="Van (jaar)"><input value={e.van} onChange={set('van')} placeholder="2016" inputMode="numeric" /></Field>
        <Field label="Tot (jaar)"><input value={e.tot} onChange={set('tot')} placeholder="2020" inputMode="numeric" /></Field>
      </div>
      <label className="terms"><input type="checkbox" checked={e.diploma} onChange={(ev) => setE({ ...e, diploma: ev.target.checked })} /><i className="box"><Icon n="check" size={12} /></i><span>Diploma behaald</span></label>
      <Btn full kind="yellow" disabled={!e.opleiding.trim()} onClick={save}>Opslaan</Btn>
    </Modal>
  )
}

function TextModal({ title, label, value, placeholder, rows = 1, onSave, onClose }: { title: string; label: string; value: string; placeholder: string; rows?: number; onSave: (v: string) => void; onClose: () => void }) {
  const [v, setV] = useState(value)
  return (
    <Modal open onClose={onClose} title={title}>
      <Field label={label}>{rows > 1 ? <textarea rows={rows} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} /> : <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />}</Field>
      <Btn full kind="yellow" onClick={() => { onSave(v.trim()); onClose() }}>Opslaan</Btn>
    </Modal>
  )
}

const NIVEAUS = ['Basis', 'Gevorderd', 'Vloeiend', 'Moedertaal']

/** Het cv-tabblad van het profiel: alles wat een werkgever van je mag zien zodra je solliciteert. */
export function CvTab() {
  const st = useStore()
  const p = st.profile
  const [job, setJob] = useState<Job | 'new' | null>(null)
  const [edu, setEdu] = useState<Edu | 'new' | null>(null)
  const [text, setText] = useState<'summary' | 'headline' | 'contact' | null>(null)
  const [skill, setSkill] = useState('')
  const [taal, setTaal] = useState<Taal>({ taal: '', niveau: 'Gevorderd' })
  const [cursus, setCursus] = useState('')
  const [reading, setReading] = useState(false)
  const [account, setAccount] = useState(false)

  const checks: [string, boolean][] = [
    ['Korte functieomschrijving', !!p.headline],
    ['Over mij', !!p.summary],
    ['Werkervaring', p.werk.length > 0],
    ['Opleiding', p.opleidingen.length > 0],
    ['Minstens 3 skills', p.skills.length >= 3],
    ['Talen', p.talen.length > 0],
    ['Telefoonnummer en woonplaats', !!p.phone && !!p.city],
  ]
  const done = checks.filter(([, ok]) => ok).length
  const pct = Math.round((done / checks.length) * 100)
  const missing = checks.filter(([, ok]) => !ok).map(([l]) => l)

  function importCv() {
    setReading(true)
    setTimeout(() => { setReading(false); actions.importCv(DEMO_CV); toast('Cv ingelezen, controleer even of alles klopt') }, 1200)
  }
  const addSkill = () => { const t = skill.trim(); if (t && !p.skills.includes(t)) actions.patchProfile({ skills: [...p.skills, t] }); setSkill('') }

  return (
    <>
      <section className="card cv-head">
        <div className="me-row">
          <span className="avatar big">{(p.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
          <div className="cv-id">
            <h2>{p.name || 'Jouw naam'}</h2>
            <button className="cv-headline" onClick={() => setText('headline')}>{p.headline || 'Voeg een korte functieomschrijving toe'} <Icon n="edit" size={13} /></button>
          </div>
        </div>
        <ul className="cv-contact">
          <li><Icon n="mail" size={15} />{p.email || <span className="muted">E-mailadres ontbreekt</span>}</li>
          <li><Icon n="clock" size={15} />{p.phone || <span className="muted">Telefoonnummer ontbreekt</span>}</li>
          <li><Icon n="pin" size={15} />{p.city || <span className="muted">Woonplaats ontbreekt</span>}</li>
          {p.rijbewijs && <li><Icon n="compass" size={15} />Rijbewijs {p.rijbewijs}</li>}
        </ul>
        <div className="btn-row">
          <Btn kind="ghost" small arrow={false} onClick={() => (p.created ? setAccount(true) : setText('contact'))}>{p.created ? 'Accountgegevens' : 'Contactgegevens'}</Btn>
          {p.created && <button className="link" onClick={() => setText('contact')}>Telefoon en woonplaats</button>}
        </div>

        <div className="cv-meter" aria-label={`Profiel ${pct}% compleet`}>
          <div className="cv-meter-top"><b>{pct}% compleet</b><small className="muted">{done} van {checks.length}</small></div>
          <div className="bar"><i style={{ width: pct + '%' }} /></div>
          {missing.length > 0 ? <p className="muted small-note">Nog aan te vullen: {missing.join(', ').toLowerCase()}. Een vollediger profiel valt eerder op bij werkgevers.</p> : <p className="muted small-note">Je profiel is compleet.</p>}
        </div>
      </section>

      <button className="drop slim" onClick={importCv} disabled={reading}>
        {reading ? <span className="spinner" /> : <Icon n="file" size={22} />}
        <span><b>{reading ? 'We lezen je cv…' : p.cv ? `Ander cv uploaden (nu: ${p.cv.file})` : 'Upload je cv'}</b><small>We vullen werkervaring, opleidingen en skills voor je in. Wat je al hebt ingevuld blijft staan (demo)</small></span>
      </button>

      <Section title="Over mij" icon="user" onAdd={() => setText('summary')} addLabel={p.summary ? 'Bewerken' : 'Toevoegen'}>
        {p.summary ? <p className="cv-text">{p.summary}</p> : <Empty>Vertel in een paar zinnen wie je bent en wat je zoekt.</Empty>}
      </Section>

      <Section title="Werkervaring" icon="briefcase" onAdd={() => setJob('new')}>
        {p.werk.length === 0 && <Empty>Nog geen werkervaring toegevoegd. Ook bijbanen en stages tellen mee.</Empty>}
        <ol className="cv-list">
          {p.werk.map((w) => (
            <li key={w.id}>
              <i className="cv-dot" />
              <div>
                <h4>{w.functie}</h4>
                <p className="cv-sub">{w.bedrijf}{w.plaats ? ` · ${w.plaats}` : ''}</p>
                <small className="muted">{period(w.van, w.tot)}</small>
                {w.omschrijving && <p className="cv-text">{w.omschrijving}</p>}
                <span className="cv-actions"><button className="link" onClick={() => setJob(w)}>Bewerken</button><button className="link danger" onClick={() => { actions.patchProfile({ werk: p.werk.filter((x) => x.id !== w.id) }); toast('Functie verwijderd', { label: 'Ongedaan', run: () => actions.patchProfile({ werk: p.werk }) }) }}>Verwijderen</button></span>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Opleidingen" icon="cap" onAdd={() => setEdu('new')}>
        {p.opleidingen.length === 0 && <Empty>Nog geen opleidingen toegevoegd.</Empty>}
        <ol className="cv-list">
          {p.opleidingen.map((o) => (
            <li key={o.id}>
              <i className="cv-dot" />
              <div>
                <h4>{o.opleiding}</h4>
                <p className="cv-sub">{o.instelling}</p>
                <small className="muted">{period(o.van, o.tot)}{o.diploma ? ' · diploma behaald' : ' · niet afgerond'}</small>
                <span className="cv-actions"><button className="link" onClick={() => setEdu(o)}>Bewerken</button><button className="link danger" onClick={() => { actions.patchProfile({ opleidingen: p.opleidingen.filter((x) => x.id !== o.id) }); toast('Opleiding verwijderd', { label: 'Ongedaan', run: () => actions.patchProfile({ opleidingen: p.opleidingen }) }) }}>Verwijderen</button></span>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Skills" icon="spark">
        <div className="chips">
          {p.skills.map((s) => <Chip key={s} active onClick={() => actions.patchProfile({ skills: p.skills.filter((x) => x !== s) })}>{s} <Icon n="x" size={12} /></Chip>)}
          {p.skills.length === 0 && <span className="muted">Nog geen skills toegevoegd</span>}
        </div>
        <form className="add-row" onSubmit={(e) => { e.preventDefault(); addSkill() }}>
          <input value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="Skill toevoegen…" aria-label="Skill toevoegen" />
          <button className="icon-btn" aria-label="Toevoegen" type="submit"><Icon n="plus" /></button>
        </form>
      </Section>

      <Section title="Talen" icon="mail">
        <div className="chips">
          {p.talen.map((t) => <Chip key={t.taal} onClick={() => actions.patchProfile({ talen: p.talen.filter((x) => x.taal !== t.taal) })}>{t.taal} · {t.niveau.toLowerCase()} <Icon n="x" size={12} /></Chip>)}
          {p.talen.length === 0 && <span className="muted">Nog geen talen toegevoegd</span>}
        </div>
        <form className="add-row" onSubmit={(e) => { e.preventDefault(); if (taal.taal.trim()) { actions.patchProfile({ talen: [...p.talen.filter((x) => x.taal !== taal.taal.trim()), { ...taal, taal: taal.taal.trim() }] }); setTaal({ ...taal, taal: '' }) } }}>
          <input value={taal.taal} onChange={(e) => setTaal({ ...taal, taal: e.target.value })} placeholder="Taal, bijvoorbeeld Engels" aria-label="Taal toevoegen" />
          <select value={taal.niveau} onChange={(e) => setTaal({ ...taal, niveau: e.target.value })} aria-label="Niveau">{NIVEAUS.map((n) => <option key={n}>{n}</option>)}</select>
          <button className="icon-btn" aria-label="Toevoegen" type="submit"><Icon n="plus" /></button>
        </form>
      </Section>

      <Section title="Cursussen en certificaten" icon="file">
        {p.cursussen.length === 0 && <Empty>Nog geen cursussen of certificaten toegevoegd.</Empty>}
        <ul className="bullets">
          {p.cursussen.map((c) => <li key={c}>{c} <button className="link danger" onClick={() => actions.patchProfile({ cursussen: p.cursussen.filter((x) => x !== c) })}>Verwijder</button></li>)}
        </ul>
        <form className="add-row" onSubmit={(e) => { e.preventDefault(); const t = cursus.trim(); if (t) actions.patchProfile({ cursussen: [...p.cursussen, t] }); setCursus('') }}>
          <input value={cursus} onChange={(e) => setCursus(e.target.value)} placeholder="Bijvoorbeeld VCA-certificaat (2023)" aria-label="Cursus toevoegen" />
          <button className="icon-btn" aria-label="Toevoegen" type="submit"><Icon n="plus" /></button>
        </form>
      </Section>

      {job && <JobModal job={job === 'new' ? null : job} onClose={() => setJob(null)} />}
      {edu && <EduModal edu={edu === 'new' ? null : edu} onClose={() => setEdu(null)} />}
      {text === 'summary' && <TextModal title="Over mij" label="Vertel kort wie je bent" value={p.summary} rows={5} placeholder="Wie ben je, waar ben je goed in en wat zoek je?" onSave={(v) => actions.patchProfile({ summary: v })} onClose={() => setText(null)} />}
      {text === 'headline' && <TextModal title="Functieomschrijving" label="Wat doe je nu?" value={p.headline} placeholder="Bijvoorbeeld marketing medewerker bij Studio Noord" onSave={(v) => actions.patchProfile({ headline: v })} onClose={() => setText(null)} />}
      {text === 'contact' && <ContactModal onClose={() => setText(null)} />}
      <AccountModal open={account} onClose={() => setAccount(false)} onDone={() => toast('Profiel opgeslagen')} title="Mijn gegevens" cta="Opslaan" />
    </>
  )
}

function ContactModal({ onClose }: { onClose: () => void }) {
  const p = useStore().profile
  const [phone, setPhone] = useState(p.phone)
  const [city, setCity] = useState(p.city)
  const [rijbewijs, setRijbewijs] = useState(p.rijbewijs)
  return (
    <Modal open onClose={onClose} title="Contactgegevens">
      <Field label="Telefoonnummer"><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="06 12 34 56 78" type="tel" /></Field>
      <Field label="Woonplaats"><input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Groningen" /></Field>
      <Field label="Rijbewijs (optioneel)"><input value={rijbewijs} onChange={(e) => setRijbewijs(e.target.value)} placeholder="B" /></Field>
      <p className="muted small-note">Werkgevers zien dit pas als je solliciteert.</p>
      <Btn full kind="yellow" onClick={() => { actions.patchProfile({ phone: phone.trim(), city: city.trim(), rijbewijs: rijbewijs.trim() }); onClose() }}>Opslaan</Btn>
    </Modal>
  )
}
