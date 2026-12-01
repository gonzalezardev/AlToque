import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../AuthContext.jsx';
import { useUser } from '../hooks/useUser.js';
import { acceptApplicant, cancelSlot, revealDueReviews } from '../lib/api.js';
import { errMsg, fmtDateTime, isPast } from '../lib/helpers.js';
import { ModeLabel } from '../components/slots.jsx';
import { ApplicantCard, ConfirmModal, WhatsAppUnlockButton } from '../components/turnos.jsx';

const STATUS = {
  open: 'Abierto', confirmed: 'Confirmado', cancelled: 'Cancelado', completed: 'Completado',
  pending: 'Pendiente', accepted: 'Aceptada', rejected: 'Rechazada',
};

function SlotSummary({ slot }) {
  return (
    <>
      <div className="row between">
        <span className={`badge ${slot.mode === 'sos' ? 'badge-sos' : 'badge-ensayo'}`}><ModeLabel slot={slot} /></span>
        <span className={`pill pill-${slot.status}`}>{STATUS[slot.status]}</span>
      </div>
      <h3>{slot.instrumentNeeded} · {slot.bandName}</h3>
      <p className="muted">📅 {fmtDateTime(slot.dateTime)} · 📍 {slot.studioName}, {slot.zone}</p>
    </>
  );
}

function RateLink({ slot, uid }) {
  if (slot.status !== 'confirmed' || !isPast(slot.dateTime)) return null;
  if ((slot.reviewedBy || []).includes(uid)) return <p className="muted">✅ Ya calificaste este turno.</p>;
  return <Link className="btn btn-ghost" to={`/calificar/${slot.id}`}>⭐ Calificar</Link>;
}

function ConfirmedMusician({ slot, app }) {
  const m = useUser(slot.confirmedMusicianId);
  const msg = `Hola ${m?.name || ''}! Soy de ${slot.bandName} (AlToque). Quedamos para el ${fmtDateTime(slot.dateTime)} en ${slot.studioName}. ¿Te paso los temas?`;
  return (
    <>
      {app && <ApplicantCard app={app} />}
      {!isPast(slot.dateTime) && <WhatsAppUnlockButton slotId={slot.id} otherUserId={slot.confirmedMusicianId} message={msg} />}
    </>
  );
}

function Published({ uid }) {
  const [slots, setSlots] = useState(null);
  const [apps, setApps] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(
    () =>
      onSnapshot(query(collection(db, 'slots'), where('creatorId', '==', uid)), (s) =>
        setSlots(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.dateTime.toMillis() - a.dateTime.toMillis()))
      ),
    [uid]
  );
  useEffect(
    () => onSnapshot(query(collection(db, 'applications'), where('creatorId', '==', uid)), (s) => setApps(s.docs.map((d) => ({ id: d.id, ...d.data() })))),
    [uid]
  );

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      setConfirm(null);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (slots === null) return <div className="center"><div className="spinner" /></div>;
  if (!slots.length) return <p className="muted center-text">Todavía no publicaste turnos.</p>;

  return (
    <>
      {error && <p className="error">{error}</p>}
      {slots.map((slot) => {
        const slotApps = apps.filter((a) => a.slotId === slot.id);
        const pending = slotApps.filter((a) => a.status === 'pending');
        const accepted = slotApps.find((a) => a.status === 'accepted');
        return (
          <article key={slot.id} className="card">
            <SlotSummary slot={slot} />
            {slot.status === 'open' && (
              <>
                <h4>Postulantes ({pending.length})</h4>
                {!pending.length && <p className="muted">Todavía no hay postulantes.</p>}
                {pending.map((a) => <ApplicantCard key={a.id} app={a} onAccept={(app) => setConfirm({ slot, app, pending })} />)}
                <button className="btn btn-ghost" onClick={() => setConfirm({ slot, cancel: true, pending })}>Cancelar turno</button>
              </>
            )}
            {slot.status === 'confirmed' && <ConfirmedMusician slot={slot} app={accepted} />}
            <RateLink slot={slot} uid={uid} />
          </article>
        );
      })}
      {confirm && !confirm.cancel && (
        <ConfirmModal
          title="¿Aceptar a este músico?"
          text="El turno pasa a confirmado, sale del feed y el resto de las postulaciones se rechazan automáticamente. Se habilita el WhatsApp para ambos."
          confirmLabel="Aceptar"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => run(() => acceptApplicant(confirm.slot.id, confirm.app, confirm.pending.filter((a) => a.id !== confirm.app.id)))}
        />
      )}
      {confirm?.cancel && (
        <ConfirmModal
          title="¿Cancelar el turno?"
          text="Se baja del feed y se rechazan las postulaciones pendientes."
          confirmLabel="Cancelar turno"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => run(() => cancelSlot(confirm.slot.id, confirm.pending))}
        />
      )}
    </>
  );
}

function Applications({ uid }) {
  const [apps, setApps] = useState(null);
  const [slots, setSlots] = useState({});

  useEffect(
    () =>
      onSnapshot(query(collection(db, 'applications'), where('musicianId', '==', uid)), async (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setApps(list);
        const ids = [...new Set(list.map((a) => a.slotId))];
        const entries = await Promise.all(
          ids.map(async (id) => {
            const s = await getDoc(doc(db, 'slots', id));
            return [id, s.exists() ? { id, ...s.data() } : null];
          })
        );
        setSlots(Object.fromEntries(entries));
      }),
    [uid]
  );

  if (apps === null) return <div className="center"><div className="spinner" /></div>;
  if (!apps.length) return <p className="muted center-text">Todavía no te postulaste a ningún turno.</p>;

  return apps.map((a) => {
    const slot = slots[a.slotId];
    if (!slot) return null;
    const mine = a.status === 'accepted' && slot.confirmedMusicianId === uid;
    const msg = `Hola! Soy el músico que aceptaron en AlToque para el ${fmtDateTime(slot.dateTime)} en ${slot.studioName}. ¿Me pasás los temas?`;
    return (
      <article key={a.id} className="card">
        <SlotSummary slot={slot} />
        <p>Tu postulación: <span className={`pill pill-${a.status}`}>{STATUS[a.status]}</span></p>
        {mine && !isPast(slot.dateTime) && <WhatsAppUnlockButton slotId={slot.id} otherUserId={slot.creatorId} message={msg} />}
        {mine && <RateLink slot={slot} uid={uid} />}
      </article>
    );
  });
}

export default function MyTurns() {
  const { user } = useAuth();
  const [tab, setTab] = useState('published');

  useEffect(() => {
    revealDueReviews(user.uid).catch(() => {});
  }, [user.uid]);

  return (
    <>
      <h1>Mis turnos</h1>
      <div className="toggle">
        <button className={tab === 'published' ? 'on' : ''} onClick={() => setTab('published')}>Publicados</button>
        <button className={tab === 'applications' ? 'on' : ''} onClick={() => setTab('applications')}>Mis postulaciones</button>
      </div>
      {tab === 'published' ? <Published uid={user.uid} /> : <Applications uid={user.uid} />}
    </>
  );
}
