import { go } from '../router'
import { notifications, useNow, useStore } from '../store'
import { Icon, Sheet, timeAgo, useBool } from '../ui'

/** Belletje met alles wat op je wacht: af te ronden sollicitaties, nieuwe berichten en de account-hint. */
export function Bell({ className = '' }: { className?: string }) {
  const st = useStore()
  const now = useNow(5000)
  const [open, show, hide] = useBool()
  const list = notifications(st, now)
  const count = list.filter((n) => n.tone !== 'warn').length
  const todo = list.some((n) => n.tone === 'todo')
  return (
    <>
      <button className={`bell ${className}${todo ? ' urgent' : ''}`} aria-label={count ? `Meldingen, ${count} nieuw` : 'Meldingen'} onClick={show}>
        <Icon n="bell" size={20} />
        {count > 0 && <i className="dot">{count}</i>}
      </button>
      <Sheet open={open} onClose={hide} title="Meldingen">
        {list.length === 0 ? (
          <div className="empty small">
            <span className="empty-emoji">🔔</span>
            <h3>Geen meldingen</h3>
            <p>Je bent helemaal bij. Hier verschijnt wat er van jou wordt verwacht en wat er nieuw is.</p>
          </div>
        ) : (
          <ul className="notif-list">
            {list.map((n) => (
              <li key={n.id + n.tone}>
                <button className={`notif ${n.tone}`} onClick={() => { hide(); go(n.to) }}>
                  <span className="notif-ico"><Icon n={n.tone === 'warn' ? 'lock' : n.tone === 'todo' ? 'file' : 'mail'} size={18} /></span>
                  <span className="notif-main">
                    <small>{n.tone === 'todo' ? 'Actie nodig' : n.tone === 'warn' ? 'Tip' : 'Nieuw'}{n.at ? ` · ${timeAgo(n.at, now)}` : ''}</small>
                    <b>{n.title}</b>
                    <span>{n.text}</span>
                  </span>
                  <Icon n="arrow" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </>
  )
}
