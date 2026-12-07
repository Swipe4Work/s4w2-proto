import { useState } from 'react'
import { distLabel } from '../data'
import { go } from '../router'
import { actions, useStore } from '../store'
import { Btn, Chip, Icon, Switch, TopBar, toast } from '../ui'
import { ProfileBuilder } from './ProfileBuilder'

export function ProfileScreen() {
  const st = useStore()
  const p = st.profile
  const [editing, setEditing] = useState(false)

  return (
    <>
      <TopBar title="Profiel" />
      <div className="pad">
        <section className="card">
          {p.created && !editing ? (
            <>
              <div className="me-row">
                <span className="avatar big">{p.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                <div><h3>{p.name}</h3><p className="muted">{p.email}</p></div>
              </div>
              <div className="chips">{p.skills.map((s) => <Chip key={s}>{s}</Chip>)}</div>
              <Btn kind="ghost" arrow={false} small onClick={() => setEditing(true)}>Profiel aanpassen</Btn>
            </>
          ) : p.created ? (
            <ProfileBuilder cta="Opslaan" onDone={() => { setEditing(false); toast('Profiel opgeslagen') }} />
          ) : (
            <>
              <h3>Je hebt nog geen profiel</h3>
              <p className="muted">Dat is niet erg. Je maakt het pas aan op het moment dat je solliciteert, of als je gescout wilt worden.</p>
              <Btn kind="yellow" small onClick={() => setEditing(true)}>Nu alvast aanmaken</Btn>
            </>
          )}
          {!p.created && editing && <ProfileBuilder cta="Profiel opslaan" onDone={() => { setEditing(false); toast('Profiel opgeslagen') }} />}
        </section>

        <h2 className="section-h">Zoekprofielen</h2>
        <p className="muted">Sla je zoekinstellingen op en ontvang een melding bij nieuwe vacatures. Handig voor jezelf, op een andere locatie, of voor iemand anders.</p>
        <div className="list">
          {st.profiles.map((sp) => (
            <article key={sp.id} className={`card sp${sp.id === st.activeProfileId ? ' active' : ''}`}>
              <div className="sp-top">
                <div>
                  <b>{sp.name}</b>
                  <p className="muted">{[sp.prefs.functie || 'Alle functies', sp.prefs.regio || 'Heel Nederland', distLabel(sp.prefs.afstand)].join(' · ')}</p>
                </div>
                {sp.id === st.activeProfileId && <i className="stage-pill">Actief</i>}
              </div>
              <div className="sp-row">
                <span><Icon n="bell" size={16} /> Meldingen</span>
                <Switch on={sp.notify} label={`Meldingen voor ${sp.name}`} onChange={(v) => { actions.patchSearchProfile(sp.id, { notify: v }); toast(v ? 'Je krijgt een mail of push bij nieuwe vacatures (demo)' : 'Meldingen uit') }} />
              </div>
              <div className="sp-actions">
                {sp.id !== st.activeProfileId && <Btn kind="ghost" small arrow={false} onClick={() => { actions.setActive(sp.id); go('/feed') }}>Bekijk in feed</Btn>}
                {st.profiles.length > 1 && <button className="link danger" onClick={() => actions.deleteSearchProfile(sp.id)}>Verwijderen</button>}
              </div>
            </article>
          ))}
        </div>
        <Btn kind="ghost" to="/zoeken" arrow={false}>+ Nieuw zoekprofiel via zoeken</Btn>

        <h2 className="section-h">Laat je scouten</h2>
        <section className="card">
          <div className="sp-row">
            <span><b>Open om gescout te worden</b><small className="muted block">Werkgevers die iets zoeken dat bij jou past, kunnen jou (anoniem) bekijken en een seintje sturen.</small></span>
            <Switch on={p.scoutable} label="Open om gescout te worden" onChange={(v) => {
              if (v && !p.created) { setEditing(true); toast('Maak eerst je profiel compleet'); window.scrollTo({ top: 0 }); return }
              actions.patchProfile({ scoutable: v, scoutProfileIds: v && !p.scoutProfileIds.length ? st.profiles.slice(0, 1).map((x) => x.id) : p.scoutProfileIds })
            }} />
          </div>
          {p.scoutable && (
            <>
              <p className="muted small-note">Voor welke zoekprofielen mag je gescout worden?</p>
              <div className="chips">
                {st.profiles.map((sp) => {
                  const on = p.scoutProfileIds.includes(sp.id)
                  return <Chip key={sp.id} active={on} onClick={() => actions.patchProfile({ scoutProfileIds: on ? p.scoutProfileIds.filter((x) => x !== sp.id) : [...p.scoutProfileIds, sp.id] })}>{sp.name}</Chip>
                })}
              </div>
              <p className="muted small-note"><Icon n="lock" size={12} /> Je naam en contactgegevens blijven verborgen tot jij reageert.</p>
            </>
          )}
        </section>
      </div>
    </>
  )
}
