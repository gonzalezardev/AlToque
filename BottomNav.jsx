import { NavLink } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function BottomNav() {
  const { user } = useAuth();
  const items = [
    { to: '/', label: 'Feed', icon: '🎸', end: true },
    { to: '/publicar', label: 'Publicar', icon: '➕' },
    { to: '/mis-turnos', label: 'Mis turnos', icon: '📋' },
    { to: `/perfil/${user.uid}`, label: 'Perfil', icon: '👤' },
  ];
  return (
    <nav className="bottom-nav">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="nav-icon">{i.icon}</span>
          <span>{i.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
