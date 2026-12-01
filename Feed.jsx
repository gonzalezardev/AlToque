import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../AuthContext.jsx';
import { applyToSlot } from '../lib/api.js';
import { errMsg, isSuspended } from '../lib/helpers.js';
import { FilterBar, ModeToggle, SlotCard } from '../components/slots.jsx';

export default function Feed() {
  const { user, profile } = useAuth();
  const [slots, setSlots] = useState(null);
  const [applied, setApplied] = useState(new Set());
  const [mode, setMode] = useState('todos');
  const [filters, setFilters] = useState({ instrument: '', zone: '' });
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  useEffect(
    () =>
      onSnapshot(query(collection(db, 'slots'), where('status', '==', 'open')), (s) =>
        setSlots(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      ),
    []
  );

  useEffect(
    () =>
      onSnapshot(query(collection(db, 'applications'), where('musicianId', '==', user.uid)), (s) =>
        setApplied(new Set(s.docs.map((d) => d.data().slotId)))
      ),
    [user.uid]
  );

  const visible = useMemo(() => {
    const now = Date.now();
    return (slots || [])
      .filter((s) => s.dateTime.toMillis() > now)
      .filter((s) => mode === 'todos' || s.mode === mode)
      .filter((s) => !filters.instrument || s.instrumentNeeded === filters.instrument)
      .filter((s) => !filters.zone || s.zone === filters.zone)
      .sort((a, b) => a.dateTime.toMillis() - b.dateTime.toMillis());
  }, [slots, mode, filters]);

  const apply = async (slot) => {
    setBusyId(slot.id);
    setError('');
    try {
      await applyToSlot(slot, user.uid);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusyId(null);
    }
  };

  const suspended = isSuspended(profile);

  return (
    <>
      <h1>Turnos</h1>
      <ModeToggle value={mode} onChange={setMode} />
      <FilterBar filters={filters} onChange={setFilters} />
      {suspended && <div className="alert">⛔ Tu cuenta está suspendida: no podés postularte ni publicar por ahora.</div>}
      {error && <p className="error">{error}</p>}
      {slots === null && <div className="center"><div className="spinner" /></div>}
      {slots && !visible.length && <p className="muted center-text">No hay turnos abiertos con esos filtros. ¡Publicá el primero!</p>}
      {visible.map((s) => (
        <SlotCard
          key={s.id}
          slot={s}
          mine={s.creatorId === user.uid}
          applied={applied.has(s.id)}
          busy={busyId === s.id}
          disabled={suspended}
          onApply={apply}
        />
      ))}
    </>
  );
}
