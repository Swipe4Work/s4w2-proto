import { useState } from 'react'
import { emptyFilters, filterChips, search } from '../data'
import { go } from '../router'
import { type SearchProfile, actions, useStore } from '../store'
import { Btn, Chip, Icon, Switch, TopBar, toast } from '../ui'
import { NoProfile, ProfileEditor } from './Filters'
import { AccountModal } from './ProfileBuilder'

function ProfileCard({ sp, active, onEdit }: { sp: SearchProfile; active: boolean; onEdit: () => void }) {
  const st = useStore()
  const [building, setBuilding] = useState(false)
  const chips = filterChips(sp.prefs)
  const count = search(sp.prefs).length
  return (
    <article className={`card sp${active ? ' active' : ''}`}>
      <div className="sp-top">
        <div>
          <h3>{sp.name}</h3>
          <p className="muted">{count} vacatures{active ? ' · actief in Ontdek' : ''}</p>
        </div>
        <button className="edit-btn" onClick={onEdit}><Icon n="sliders" size={16} /> Bewerken</button>
      </div>
      <div className="chips small">{chips.length ? chips.map((c) => <Chip key={c.key}>{c.label}</Chip>) : <Chip>Alle vacatures</Chip>}</div>
      <div className="sp-row">
        <span><Icon n="bell" size={16} /> Meldingen</span>
        <Switch on={sp.notify} label={`Meldingen voor ${sp.name}`} onChange={(v) => { actions.patchSearchProfile(sp.id, { notify: v }); toast(v ? 'Je krijgt een mail of push bij nieuwe vacatures (demo)' : 'Meldingen uit') }} />
      </div>
      <div className="sp-row">
        <span><Icon n="eye" size={16} /> Laat werkgevers mij scouten</span>
        <Switch on={sp.scout} label={`Scouting voor ${sp.name}`} onChange={(v) => {
          if (v && !st.profile.created) { setBuilding(true); return }
          actions.patchSearchProfile(sp.id, { scout: v })
          toast(v ? 'Werkgevers kunnen je nu (anoniem) vinden voor dit zoekprofiel' : 'Scouting uit voor dit zoekprofiel')
        }} />
      </div>
      {!active && <Btn kind="ghost" small arrow={false} onClick={() => { actions.setActive(sp.id); go('/feed') }}>Bekijk vacatures</Btn>}
      <AccountModal open={building} onClose={() => setBuilding(false)} onDone={() => { actions.patchSearchProfile(sp.id, { scout: true }); toast('Werkgevers kunnen je nu (anoniem) vinden voor dit zoekprofiel') }} title="Eerst even je profiel" intro="Om gescout te kunnen worden hebben we je profiel nodig. Je naam blijft verborgen voor werkgevers tot jij reageert." cta="Profiel opslaan en scouting aan" />
    </article>
  )
}

export function ProfileScreen() {
  const st = useStore()
  const p = st.profile
  const [editAccount, setEditAccount] = useState(false)
  const [editor, setEditor] = useState<string | 'new' | null>(null)

  return (
    <>
      <TopBar title="Profiel" />
      <div className="pad">
        {st.profiles.length === 0 ? (
          <NoProfile compact />
        ) : (
          <>
            <h2 className="section-h first">Zoekprofielen</h2>
            <p className="muted">Elk zoekprofiel heeft een eigen naam en filters, en je stelt per zoekprofiel in of je meldingen wilt en of werkgevers je mogen scouten. Handig voor jezelf op verschillende locaties, of voor iemand anders.</p>
            <div className="sp-grid">
              {st.profiles.map((sp) => <ProfileCard key={sp.id} sp={sp} active={sp.id === st.activeProfileId} onEdit={() => setEditor(sp.id)} />)}
            </div>
            <Btn kind="yellow" onClick={() => setEditor('new')}>Nieuw zoekprofiel</Btn>

          </>
        )}

        <h2 className="section-h">Mijn gegevens</h2>
        <section className="card">
          {p.created ? (
            <>
              <div className="me-row">
                <span className="avatar big">{p.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                <div><h3>{p.name}</h3><p className="muted">{p.email}</p></div>
              </div>
              <div className="chips">{p.skills.map((s) => <Chip key={s}>{s}</Chip>)}</div>
              <Btn kind="ghost" arrow={false} small onClick={() => setEditAccount(true)}>Gegevens aanpassen</Btn>
            </>
          ) : (
            <>
              <h3>Je hebt nog geen profiel</h3>
              <p className="muted">Dat is niet erg. Je maakt het pas aan op het moment dat je solliciteert, of als je gescout wilt worden.</p>
              <Btn kind="yellow" small onClick={() => setEditAccount(true)}>Nu alvast aanmaken</Btn>
            </>
          )}
        </section>
      </div>

      <AccountModal open={editAccount} onClose={() => setEditAccount(false)} onDone={() => toast('Profiel opgeslagen')} title={p.created ? 'Mijn gegevens' : 'Maak je profiel aan'} intro={p.created ? undefined : 'Je naam en e-mailadres zijn voor werkgevers pas zichtbaar als je solliciteert.'} cta={p.created ? 'Opslaan' : 'Profiel opslaan'} />

      {editor && <ProfileEditor key={editor} open onClose={() => setEditor(null)} profile={editor === 'new' ? null : st.profiles.find((x) => x.id === editor)} initial={emptyFilters()} />}
    </>
  )
}
