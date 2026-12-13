import { Link } from 'react-router-dom'
import BrandMark from '../common/BrandMark'

// Bagian sidebar yang dipakai bersama oleh panel Admin Toko dan SysAdmin:
// merek, lalu menu yang dikelompokkan. Warna aksen diatur lewat variabel --cn-accent pada <aside>.
export function ConsoleBrand({ role, onNavigate }) {
  return (
    <div className="cn-brand">
      <Link to="/" className="cn-brand-link" onClick={onNavigate}>
        <BrandMark size={36} nameSize="0.8rem" />
      </Link>
      <span className="cn-role">{role}</span>
    </div>
  )
}

// groups: [{ title, items: [{ to, icon, label, exact }] }]
export function ConsoleNav({ groups, isActive, onNavigate }) {
  return (
    <nav className="cn-nav" aria-label="Menu utama">
      {groups.map(({ title, items }) => (
        <div className="cn-group" key={title}>
          <div className="cn-group-title">{title}</div>
          {items.map(({ to, icon, label, exact }) => {
            const active = isActive(to, exact)
            return (
              <Link key={to} to={to} onClick={onNavigate}
                className={`cn-link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}>
                {icon}
                <span>{label}</span>
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
