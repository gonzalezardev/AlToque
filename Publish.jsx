import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { publishSlot } from '../lib/api.js';
import { INSTRUMENTS, ZONES } from '../lib/constants.js';
import { cleanIg, errMsg, isSuspended } from '../lib/helpers.js';
import { DateTimePicker, ModeSelector } from '../components/forms.jsx';

export default function Publish() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    mode: 'ensayo', instrumentNeeded: '', date: '', time: '', studioName: '', zone: '',
    bandName: '', bandInstagram: '', amount: '', references: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const suspended = isSuspended(profile);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const dateTime = new Date(`${form.date}T${form.time}`);
    if (isNaN(dateTime) || dateTime.getTime() <= Date.now()) return setError('Elegí un día y horario a futuro.');
    if (form.mode === 'sos' && !(Number(form.amount) > 0)) return setError('Indicá el monto del cachet para el reemplazo.');
    setBusy(true);
    try {
      await publishSlot(user.uid, {
        ...form,
        bandInstagram: cleanIg(form.bandInstagram),
        bandName: form.bandName.trim(),
        studioName: form.studioName.trim(),
        references: form.references.trim(),
        dateTime,
      });
      navigate('/mis-turnos');
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Publicar turno</h1>
      {suspended && <div className="alert">⛔ Tu cuenta está suspendida: no podés publicar turnos por ahora.</div>}
      <form onSubmit={submit} className="form">
        <ModeSelector value={form.mode} onChange={(mode) => setForm({ ...form, mode })} />
        <label>Instrumento requerido
          <select value={form.instrumentNeeded} onChange={set('instrumentNeeded')} required>
            <option value="">Elegí…</option>
            {INSTRUMENTS.map((i) => <option key={i}>{i}</option>)}
          </select>
        </label>
        <div>
          <span className="label-text">Día y horario</span>
          <DateTimePicker date={form.date} time={form.time} onDate={(date) => setForm({ ...form, date })} onTime={(time) => setForm({ ...form, time })} />
        </div>
        <label>Sala<input placeholder="Ej: Sala El Cubo" value={form.studioName} onChange={set('studioName')} required /></label>
        <label>Barrio de la sala
          <select value={form.zone} onChange={set('zone')} required>
            <option value="">Elegí…</option>
            {ZONES.map((z) => <option key={z}>{z}</option>)}
          </select>
        </label>
        <label>Nombre de la banda<input value={form.bandName} onChange={set('bandName')} required /></label>
        <label>@Instagram de la banda<input placeholder="@labanda" value={form.bandInstagram} onChange={set('bandInstagram')} required /></label>
        {form.mode === 'sos' && (
          <label>Cachet para el suplente ($)
            <input type="number" min="1" inputMode="numeric" value={form.amount} onChange={set('amount')} required />
          </label>
        )}
        <label>2 o 3 referencias musicales<input placeholder="Rock nacional, Blues…" value={form.references} onChange={set('references')} required /></label>
        <p className="muted">La sala corre siempre por cuenta de la banda.</p>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-big" disabled={busy || suspended}>{busy ? 'Publicando…' : 'Publicar turno'}</button>
      </form>
    </>
  );
}
