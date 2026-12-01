import { Link } from 'react-router-dom';
import { TAG_LABELS } from '../lib/constants.js';
import { fmtDateTime, isSuspended, toDate } from '../lib/helpers.js';
import { useUser } from '../hooks/useUser.js';
import { InstagramBadge } from './slots.jsx';

export function ProfileHeader({ p, own, onLogout }) {
  return (
    <header className="profile-header">
      <div className="avatar">{(p.name || '?')[0].toUpperCase()}</div>
      <h1>{p.name}</h1>
      <InstagramBadge user={p.instagram} />
      <p className="muted">{(p.instruments || []).join(' · ')} · {p.zone}</p>
      {own && (
        <div className="row gap center-row">
          <Link className="btn btn-ghost" to="/onboarding">Editar perfil</Link>
          <button className="btn btn-ghost" onClick={onLogout}>Salir</button>
        </div>
      )}
    </header>
  );
}

export function RatingSummary({ p }) {
  if (!p.reviewsCount) return <div className="card center-text muted">Todavía sin reseñas</div>;
  const full = Math.round(p.ratingAvg);
  return (
    <div className="card center-text">
      <div className="big-rating">{Number(p.ratingAvg).toFixed(1)}</div>
      <div className="stars">{'★'.repeat(full)}{'☆'.repeat(5 - full)}</div>
      <div className="muted">{p.reviewsCount} reseña{p.reviewsCount > 1 ? 's' : ''}</div>
    </div>
  );
}

export function ConductTags({ tagsCount }) {
  const list = Object.entries(tagsCount || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  if (!list.length) return null;
  return (
    <div className="tags">
      {list.map(([id, n]) => <span key={id} className="tag">{TAG_LABELS[id]} ×{n}</span>)}
    </div>
  );
}

export function StrikeWarning({ p }) {
  if (isSuspended(p)) {
    return <div className="alert">⛔ Cuenta suspendida hasta el {toDate(p.suspendedUntil).toLocaleDateString('es-AR')}.</div>;
  }
  if (p.strikes > 0) {
    return <div className="alert">⚠ {p.strikes} strike{p.strikes > 1 ? 's' : ''} por ausencia o cancelación sobre la hora. Con 2 strikes la cuenta se suspende 15 días.</div>;
  }
  return null;
}

function ReviewItem({ r }) {
  const from = useUser(r.fromUserId);
  return (
    <div className="card">
      <div className="row between">
        <strong>{from?.name || '...'} <span className="muted">({r.reviewerRole === 'band' ? 'Banda' : 'Músico'})</span></strong>
        <span className="stars">{'★'.repeat(r.stars)}</span>
      </div>
      <div className="tags">{r.tags.map((t) => <span key={t} className="tag">{TAG_LABELS[t]}</span>)}</div>
      {r.comment && <p>{r.comment}</p>}
      {r.createdAt && <small className="muted">{fmtDateTime(r.createdAt)}</small>}
    </div>
  );
}

export function ReviewList({ reviews }) {
  if (!reviews.length) return null;
  return (
    <section>
      <h2>Reseñas</h2>
      {reviews.map((r) => <ReviewItem key={r.id} r={r} />)}
    </section>
  );
}
