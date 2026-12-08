import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { type Vacancy, agoLabel, distanceTo, hoursLabel, photoOf, salaryLabel, sectorOf } from './data'
import { actions, useStore } from './store'
import { go, href } from './router'

const P: Record<string, string> = {
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm3.2-12.2-1.8 4.6-4.6 1.8 1.8-4.6 4.6-1.8Z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5',
  bookmark: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z',
  mail: 'M4 6h16v12H4V6Zm0 1 8 6 8-6',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  share: 'M12 15V4m0 0L8 8m4-4 4 4M5 12v7h14v-7',
  pin: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v5l3 2',
  euro: 'M17 7a6 6 0 1 0 0 10M4 10h9M4 14h9',
  check: 'm5 12 5 5 9-10',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  back: 'M19 12H5m6-6-6 6 6 6',
  x: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  down: 'm6 9 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  edit: 'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4',
  briefcase: 'M4 8h16v11H4V8Zm5 0V5h6v3M4 13h16',
  cap: 'm2 9 10-5 10 5-10 5L2 9Zm5 3v5c0 1 2.200 2 5 2s5-1 5-2v-5',
  sliders: 'M4 7h9m4 0h3M4 17h3m4 0h9M15 4v6M9 14v6',
  bell: 'M6 17V11a6 6 0 1 1 12 0v6l1.5 2h-15L6 17Zm4 4h4',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z',
  trash: 'M5 7h14M10 7V4h4v3m-8 0 1 13h10l1-13',
  file: 'M7 3h7l4 4v14H7V3Zm7 0v4h4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  lock: 'M6 11h12v9H6v-9Zm3 0V8a3 3 0 1 1 6 0v3',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.2-1.3L14.300 3h-4l-.4 2.4a7.600 7.600 0 0 0-2.200 1.300l-2.400-1-2 3.400 2 1.600a7.400 7.400 0 0 0 0 2.600l-2 1.600 2 3.400 2.400-1c.700.500 1.400.900 2.200 1.300l.400 2.400h4l.4-2.400c.800-.300 1.500-.800 2.200-1.300l2.400 1 2-3.400-2-1.600c.1-.4.100-.9.100-1.300Z',
}

export function Icon({ n, size = 20, fill = false }: { n: keyof typeof P | string; size?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={P[n]} />
    </svg>
  )
}

export function Btn({ children, onClick, to, kind = 'primary', arrow = true, disabled, full, small }: {
  children: ReactNode; onClick?: () => void; to?: string; kind?: 'primary' | 'yellow' | 'ghost' | 'light'; arrow?: boolean; disabled?: boolean; full?: boolean; small?: boolean
}) {
  const cls = `btn btn-${kind}${full ? ' full' : ''}${small ? ' small' : ''}${disabled ? ' disabled' : ''}`
  const inner = (
    <>
      <span>{children}</span>
      {arrow && (
        <i className="btn-arrow">
          <Icon n="arrow" size={small ? 14 : 16} />
        </i>
      )}
    </>
  )
  if (to && !disabled) return <a className={cls} href={href(to)}>{inner}</a>
  return <button className={cls} onClick={onClick} disabled={disabled}>{inner}</button>
}

export function Chip({ children, active, onClick }: { children: ReactNode; active?: boolean; onClick?: () => void }) {
  return onClick ? (
    <button className={`chip${active ? ' on' : ''}`} onClick={onClick}>{children}</button>
  ) : (
    <span className="chip static">{children}</span>
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button className={`switch${on ? ' on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}>
      <i />
    </button>
  )
}

export function TopBar({ title, back, right }: { title?: ReactNode; back?: string | boolean; right?: ReactNode }) {
  return (
    <header className="topbar">
      {back ? (
        <button className="icon-btn" aria-label="Terug" onClick={() => (typeof back === 'string' ? go(back) : window.history.back())}>
          <Icon n="back" />
        </button>
      ) : (
        <span className="spacer" />
      )}
      <h1>{title}</h1>
      <span className="top-right">{right}</span>
    </header>
  )
}

const initials = (name: string) => name.replace(/[^\p{L}\p{N} ]/gu, '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()

export function VacancyArt({ v, tall }: { v: Vacancy; tall?: boolean }) {
  const s = sectorOf(v)
  return (
    <div className={`art${tall ? ' tall' : ''}`} style={{ '--sec': s.bg, '--secfg': s.fg, backgroundImage: `url(${photoOf(v)})` } as React.CSSProperties}>
      <span className="logo-tile" aria-hidden="true">{initials(v.company)}</span>
      <span className="art-tag">{s.short}</span>
    </div>
  )
}

export function Meta({ v, regio }: { v: Vacancy; regio?: string }) {
  const d = regio ? distanceTo(v, regio) : null
  return (
    <ul className="meta">
      <li><Icon n="pin" size={14} />{v.city}{d !== null && d > 0 ? ` · ${d} km` : ''}</li>
      <li><Icon n="clock" size={14} />{hoursLabel(v)}</li>
      <li><Icon n="euro" size={14} />{salaryLabel(v)}</li>
      <li className="meta-size">{v.size} medew.</li>
    </ul>
  )
}

export function VacancyCard({ v, regio, compact, onOpen, selected }: { v: Vacancy; regio?: string; compact?: boolean; onOpen?: (id: string) => void; selected?: boolean }) {
  const st = useStore()
  const saved = st.saved.includes(v.id)
  const applied = st.apps.some((a) => a.vacancyId === v.id)
  return (
    <article className={`vcard${compact ? ' compact' : ''}${selected ? ' sel' : ''}`}>
      <a className="vcard-link" href={href('/vacature/' + v.id)} onClick={(e) => { if (onOpen) { e.preventDefault(); onOpen(v.id) } }}>
        <VacancyArt v={v} />
        <div className="vcard-body">
          <p className="kicker">{v.company} · {agoLabel(v.daysAgo)}</p>
          <h3>{v.title}</h3>
          <Meta v={v} regio={regio} />
        </div>
      </a>
      {applied ? (
        <span className="badge-applied"><Icon n="check" size={14} /> Gesolliciteerd</span>
      ) : (
        <button className={`save-btn${saved ? ' on' : ''}`} aria-label={saved ? 'Verwijder uit bewaard' : 'Bewaar'} onClick={() => actions.toggleSave(v.id)}>
          <Icon n="bookmark" fill={saved} />
        </button>
      )}
    </article>
  )
}

// Toast -----------------------------------------------------------------

type ToastT = { text: string; action?: { label: string; run: () => void }; key: number } | null
let toastState: ToastT = null
const tl = new Set<() => void>()
let tk = 0
export function toast(text: string, action?: { label: string; run: () => void }) {
  const mine = ++tk
  toastState = { text, action, key: mine }
  tl.forEach((l) => l())
  setTimeout(() => {
    if (tk === mine) {
      toastState = null
      tl.forEach((l) => l())
    }
  }, 4200)
}
export function ToastHost() {
  const t = useSyncExternalStore((cb) => (tl.add(cb), () => tl.delete(cb)), () => toastState)
  if (!t) return null
  return (
    <div className="toast" key={t.key} role="status">
      <span>{t.text}</span>
      {t.action && <button onClick={() => { t.action!.run(); toastState = null; tl.forEach((l) => l()) }}>{t.action.label}</button>}
    </div>
  )
}

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Sluiten" onClick={onClose}><Icon n="x" /></button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() }
    }
    window.addEventListener('keydown', k, true) // vóór onderliggende overlays
    return () => window.removeEventListener('keydown', k, true)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="modal-wrap" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" aria-label="Sluiten" onClick={onClose}><Icon n="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

const mq = typeof window !== 'undefined' ? window.matchMedia('(min-width: 1000px)') : null
export function useDesktop() {
  return useSyncExternalStore(
    (cb) => { mq?.addEventListener('change', cb); return () => mq?.removeEventListener('change', cb) },
    () => !!mq?.matches,
  )
}

export function useBool(initial = false) {
  const [b, setB] = useState(initial)
  return [b, () => setB(true), () => setB(false)] as const
}

export function timeAgo(at: number, now: number) {
  const m = Math.floor((now - at) / 60000)
  if (m < 1) return 'zojuist'
  if (m < 60) return `${m} min geleden`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} uur geleden`
  return new Date(at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })
}


/** Swipe-to-confirm, zoals het iOS-slot: sleep het handvat naar rechts. Klikken of Enter werkt ook. */
export function SwipeToConfirm({ label, onDone }: { label: string; onDone: () => void }) {
  const track = useRef<HTMLDivElement>(null)
  const [x, setX] = useState(0)
  const [done, setDone] = useState(false)
  const drag = useRef<{ sx: number; max: number; moved: boolean } | null>(null)
  const HANDLE = 52

  const finish = () => { setDone(true); setX(drag.current?.max ?? (track.current ? track.current.clientWidth - HANDLE - 8 : 240)); setTimeout(onDone, 280) }
  function down(e: React.PointerEvent) {
    if (done) return
    const max = (track.current?.clientWidth ?? 300) - HANDLE - 8
    drag.current = { sx: e.clientX - x, max, moved: false }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  function move(e: React.PointerEvent) {
    const d = drag.current
    if (!d) return
    const nx = Math.min(d.max, Math.max(0, e.clientX - d.sx))
    if (nx > 4) d.moved = true
    setX(nx)
  }
  function up() {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved) { d.max = d.max; finish(); return }
    if (x > d.max * 0.8) finish()
    else setX(0)
  }
  const max = (track.current?.clientWidth ?? 300) - HANDLE - 8
  const p = Math.min(1, x / Math.max(1, max))
  return (
    <div className={`swipe-confirm${done ? ' done' : ''}`} ref={track}>
      <span className="sc-label" style={{ opacity: 1 - p * 1.2 }}>{label}</span>
      <div className="sc-fill" style={{ width: x + HANDLE + 4 }} />
      <button
        className="sc-handle" aria-label={label}
        style={{ transform: `translateX(${x}px)`, transition: drag.current ? 'none' : 'transform .3s var(--ease)' }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; setX(0) }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish() } }}
      >
        <Icon n="arrow" size={20} />
      </button>
    </div>
  )
}
