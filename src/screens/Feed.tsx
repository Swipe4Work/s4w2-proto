import { useRef, useState } from 'react'
import { type Vacancy, agoLabel } from '../data'
import { Icon, Meta, VacancyArt } from '../ui'

export function SwipeCard({ v, regio, onSaved, onOpen, selected, nudge }: { v: Vacancy; regio: string; onSaved: (v: Vacancy) => void; onOpen: (id: string) => void; selected: boolean; nudge: boolean }) {
  const [dx, setDx] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'fly' | 'collapse'>('idle')
  const drag = useRef<{ x: number; y: number; lock: '' | 'x' | 'y'; id: number } | null>(null)
  const moved = useRef(false)
  const THRESHOLD = 96

  function down(e: React.PointerEvent) {
    drag.current = { x: e.clientX, y: e.clientY, lock: '', id: e.pointerId }
    moved.current = false
  }
  function move(e: React.PointerEvent) {
    const d = drag.current
    if (!d) return
    const ddx = e.clientX - d.x
    const ddy = e.clientY - d.y
    if (!d.lock && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) {
      d.lock = Math.abs(ddx) > Math.abs(ddy) ? 'x' : 'y'
      if (d.lock === 'x') (e.currentTarget as HTMLElement).setPointerCapture(d.id)
    }
    if (d.lock === 'x') {
      moved.current = true
      setDx(Math.max(0, ddx))
    }
  }
  function up() {
    const d = drag.current
    drag.current = null
    if (!d || d.lock !== 'x') return
    if (dx > THRESHOLD) commit()
    else setDx(0)
  }
  function commit() {
    setPhase('fly')
    setDx(520)
    setTimeout(() => setPhase('collapse'), 180)
    setTimeout(() => onSaved(v), 480)
  }

  const progress = Math.min(1, dx / THRESHOLD)
  return (
    <div className={`swipe-wrap ${phase}`}>
      <div className="swipe-inner">
        <div className="swipe-bg" style={{ opacity: 0.25 + progress * 0.75 }}>
          <Icon n="bookmark" fill size={26} />
          <span>Bewaren</span>
        </div>
        <article
          className={`vcard feed${nudge && dx === 0 ? ' nudge' : ''}${selected ? ' sel' : ''}`}
          style={{ transform: `translateX(${dx}px)`, transition: drag.current?.lock === 'x' ? 'none' : 'transform .25s var(--ease)' }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { drag.current = null; setDx(0) }}
          onClick={() => { if (!moved.current) onOpen(v.id) }}
        >
          <VacancyArt v={v} tall />
          <div className="vcard-body">
            <p className="kicker">{v.company} · {agoLabel(v.daysAgo)}</p>
            <h3>{v.title}</h3>
            <Meta v={v} regio={regio} />
          </div>
          <button
            className="save-btn"
            aria-label="Bewaar"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); commit() }}
          >
            <Icon n="bookmark" />
          </button>
        </article>
      </div>
    </div>
  )
}
