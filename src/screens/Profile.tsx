import { useState } from 'react'
import { COMPANIES, FUNCTIES, emptyFilters, filterChips, search } from '../data'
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
      <AccountModal open={building} onClose={() => setBuilding(false)} onDone={() => { actions.patchSearchProfile(sp.id, { scout: true }); toast('Werkgevers kunnen je nu (anoniem) vinden voor dit zoekprofiel') }} title="Eerst even een account" intro="Om gescout te kunnen worden hebben we een account nodig. Je naam blijft verborgen voor werkgevers tot jij reageert." cta="Account maken en scouting aan" />
    </article>
  )
}

export function ProfileScreen() {
  const st = useStore()
  const p = st.profile
  const [editAccount, setEditAccount] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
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

        <h2 className="section-h">Blokkeerlijst</h2>
        <BlockList />

        <h2 className="section-h">Mijn account</h2>
        <section className="card">
          {p.created ? (
            <>
              <div className="me-row">
                <span className="avatar big">{p.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                <div><h3>{p.name}</h3><p className="muted">{p.email}</p></div>
              </div>
              <div className="chips">{p.skills.map((s) => <Chip key={s}>{s}</Chip>)}</div>
              <div className="btn-row">
                <Btn kind="ghost" arrow={false} small onClick={() => setEditAccount(true)}>Gegevens aanpassen</Btn>
                <button className="link" onClick={() => { actions.logout(); toast('Je bent uitgelogd') }}>Uitloggen</button>
              </div>
            </>
          ) : (
            <>
              <h3>Je bent niet ingelogd</h3>
              <p className="muted">Zoeken en vacatures bewaren kan zonder account. Een account heb je nodig om te solliciteren, om gescout te worden en om slimme zoekprofielen uit je cv te laten maken.</p>
              <div className="btn-row">
                <Btn kind="primary" small onClick={() => setEditAccount(true)}>Account maken</Btn>
                <button className="link" onClick={() => setLoginOpen(true)}>Inloggen</button>
              </div>
            </>
          )}
        </section>
      </div>

      <AccountModal open={editAccount} onClose={() => setEditAccount(false)} onDone={() => toast('Profiel opgeslagen')} title={p.created ? 'Mijn gegevens' : 'Maak je account aan'} intro={p.created ? undefined : 'Je naam en e-mailadres zijn voor werkgevers pas zichtbaar als je solliciteert.'} cta={p.created ? 'Opslaan' : 'Account maken'} />
      <AccountModal open={loginOpen} start="login" onClose={() => setLoginOpen(false)} onDone={() => toast('Welkom terug')} title="Inloggen" />

      {editor && <ProfileEditor key={editor} open onClose={() => setEditor(null)} profile={editor === 'new' ? null : st.profiles.find((x) => x.id === editor)} initial={emptyFilters()} />}
    </>
  )
}

function BlockList() {
  const st = useStore()
  const [company, setCompany] = useState('')
  const [functie, setFunctie] = useState('')
  const addCompany = () => { if (company.trim()) { actions.blockCompany(company.trim()); setCompany('') } }
  const addFunctie = () => { if (functie.trim()) { actions.blockFunctie(functie.trim().toLowerCase()); setFunctie('') } }
  return (
    <section className="card">
      <p className="muted">Bedrijven waar je nooit wilt werken en functies die je nooit wilt zien. Ze verdwijnen uit al je zoekprofielen en zoekresultaten.</p>
      <h3>Bedrijven</h3>
      <form className="add-row" onSubmit={(e) => { e.preventDefault(); addCompany() }}>
        <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Bedrijfsnaam" list="bl-companies" aria-label="Bedrijf blokkeren" />
        <datalist id="bl-companies">{COMPANIES.map((c) => <option key={c} value={c} />)}</datalist>
        <Btn kind="ghost" arrow={false} small onClick={addCompany}>Blokkeer</Btn>
      </form>
      <div className="chips">
        {st.blocked.companies.length === 0 && <span className="muted">Nog geen bedrijven geblokkeerd.</span>}
        {st.blocked.companies.map((c) => <Chip key={c} onClick={() => actions.unblock('companies', c)}>{c} <Icon n="x" size={12} /></Chip>)}
      </div>
      <h3>Functies</h3>
      <form className="add-row" onSubmit={(e) => { e.preventDefault(); addFunctie() }}>
        <input value={functie} onChange={(e) => setFunctie(e.target.value)} placeholder="Bijvoorbeeld callcenter" list="bl-functies" aria-label="Functie blokkeren" />
        <datalist id="bl-functies">{FUNCTIES.map((c) => <option key={c} value={c} />)}</datalist>
        <Btn kind="ghost" arrow={false} small onClick={addFunctie}>Blokkeer</Btn>
      </form>
      <div className="chips">
        {st.blocked.functies.length === 0 && <span className="muted">Nog geen functies geblokkeerd.</span>}
        {st.blocked.functies.map((c) => <Chip key={c} onClick={() => actions.unblock('functies', c)}>{c} <Icon n="x" size={12} /></Chip>)}
      </div>
    </section>
  )
}
