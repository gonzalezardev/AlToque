import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useUser } from '../hooks/useUser.js';
import { TAG_LABELS } from '../lib/constants.js';
import { isSuspended, waLink } from '../lib/helpers.js';
import { InstagramBadge } from './slots.jsx';

export function ApplicantCard({ app, onAccept }) {
  const m = useUser(app.musicianId);
  if (!m) return <div className="card muted">Cargando postulante…</div>;
  const topTags = Object.entries(m.tagsCount || {})
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  return (
    <div className="card applicant">
      <div className="row between">
        <div>
          <strong>{m.name}</strong> · <InstagramBadge user={m.instagram} />
          <div className="muted">{(m.instruments || []).join(', ')} · {m.zone}</div>
        </div>
        <div className="stars-mini">{m.reviewsCount ? `★ ${Number(m.ratingAvg).toFixed(1)} (${m.reviewsCount})` : 'Nuevo'}</div>
      </div>
      <div className="tags">
        {topTags.map(([id, n]) => <span key={id} className="tag">{TAG_LABELS[id]} ×{n}</span>)}
        {m.strikes > 0 && <span className="tag tag-warn">⚠ {m.strikes} strike{m.strikes > 1 ? 's' : ''}</span>}
        {isSuspended(m) && <span className="tag tag-warn">Suspendido</span>}
      </div>
      <div className="row between">
        <Link className="link" to={`/perfil/${m.id}`}>Ver perfil</Link>
        {onAccept && <button className="btn" onClick={() => onAccept(app)}>Aceptar</button>}
      </div>
    </div>
  );
}

export function ConfirmModal({ title, text, confirmLabel = 'Confirmar', busy, onConfirm, onCancel }) {
  return (
    <div className="modal-bg" onClick={onCancel}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p className="muted">{text}</p>
        <div className="row gap">
          <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button className="btn" onClick={onConfirm} disabled={busy}>{busy ? '...' : confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

// Lee el WhatsApp de la otra parte. Las reglas de Firestore solo lo permiten con el turno confirmado.
export function WhatsAppUnlockButton({ slotId, otherUserId, message }) {
  const [state, setState] = useState({ status: 'loading', number: '' });
  useEffect(() => {
    getDoc(doc(db, 'slots', slotId, 'private', otherUserId))
      .then((s) => setState({ status: s.exists() ? 'ok' : 'error', number: s.data()?.whatsapp || '' }))
      .catch(() => setState({ status: 'error', number: '' }));
  }, [slotId, otherUserId]);

  if (state.status === 'loading') return <button className="btn btn-wa" disabled>Cargando WhatsApp…</button>;
  if (state.status === 'error') return <p className="muted">No se pudo cargar el WhatsApp. Reintentá más tarde.</p>;
  return (
    <a className="btn btn-wa" href={waLink(state.number, message)} target="_blank" rel="noreferrer">
      💬 Coordinar por WhatsApp
    </a>
  );
}
