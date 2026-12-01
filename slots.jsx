import { Link } from 'react-router-dom';
import { INSTRUMENTS, ZONES } from '../lib/constants.js';
import { fmtDateTime, money } from '../lib/helpers.js';
import { useUser } from '../hooks/useUser.js';

export function InstagramBadge({ user }) {
  if (!user) return null;
  return (
    <a className="ig" href={`https://instagram.com/${user}`} target="_blank" rel="noreferrer">
      @{user}
    </a>
  );
}

export function ModeLabel({ slot }) {
  return slot.mode === 'sos'
    ? `🚨 Reemplazo pago: ${money(slot.amount)} (+ Sala cubierta)`
    : '🎸 Sala cubierta (Gratis)';
}

export function ModeToggle({ value, onChange }) {
  const opts = [['todos', 'Todos'], ['ensayo', 'Ensayo'], ['sos', 'SOS']];
  return (
    <div className="toggle">
      {opts.map(([v, l]) => (
        <button key={v} className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function FilterBar({ filters, onChange }) {
  return (
    <div className="row gap">
      <select value={filters.instrument} onChange={(e) => onChange({ ...filters, instrument: e.target.value })}>
        <option value="">Instrumento</option>
        {INSTRUMENTS.map((i) => <option key={i}>{i}</option>)}
      </select>
      <select value={filters.zone} onChange={(e) => onChange({ ...filters, zone: e.target.value })}>
        <option value="">Barrio</option>
        {ZONES.map((z) => <option key={z}>{z}</option>)}
      </select>
    </div>
  );
}

export function SlotCard({ slot, mine, applied, busy, disabled, onApply }) {
  const creator = useUser(slot.creatorId);
  const sos = slot.mode === 'sos';
  return (
    <article className={`card ${sos ? 'card-sos' : 'card-ensayo'}`}>
      <span className={`badge ${sos ? 'badge-sos' : 'badge-ensayo'}`}><ModeLabel slot={slot} /></span>
      <h3>Se busca: {slot.instrumentNeeded}</h3>
      <p className="muted">
        {slot.bandName} · <InstagramBadge user={slot.bandInstagram} />
      </p>
      <ul className="meta">
        <li>📅 {fmtDateTime(slot.dateTime)}</li>
        <li>📍 {slot.studioName} · {slot.zone}</li>
        {slot.references && <li>🎧 {slot.references}</li>}
      </ul>
      <div className="row between">
        <Link to={`/perfil/${slot.creatorId}`} className="link">
          {creator?.reviewsCount ? `★ ${Number(creator.ratingAvg).toFixed(1)} (${creator.reviewsCount})` : 'Sin reseñas aún'} · Ver perfil
        </Link>
        {mine ? (
          <span className="pill">Tu publicación</span>
        ) : applied ? (
          <span className="pill pill-ok">Postulado ✓</span>
        ) : (
          <button className="btn" disabled={busy || disabled} onClick={() => onApply(slot)}>
            {busy ? '...' : 'Me sumo'}
          </button>
        )}
      </div>
    </article>
  );
}
