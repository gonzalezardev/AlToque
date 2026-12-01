import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import { getMyWhatsapp, saveProfile } from '../lib/api.js';
import { INSTRUMENTS, ZONES } from '../lib/constants.js';
import { cleanIg, errMsg, onlyDigits } from '../lib/helpers.js';

export default function Onboarding() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const isNew = !profile;
  const [form, setForm] = useState({
    name: profile?.name || user.displayName || '',
    instagram: profile?.instagram || '',
    whatsapp: '',
    instruments: profile?.instruments || [],
    zone: profile?.zone || '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isNew) getMyWhatsapp(user.uid).then((w) => setForm((f) => ({ ...f, whatsapp: w }))).catch(() => {});
  }, [isNew, user.uid]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggleInstrument = (i) =>
    setForm({
      ...form,
      instruments: form.instruments.includes(i) ? form.instruments.filter((x) => x !== i) : [...form.instruments, i],
    });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const whatsapp = onlyDigits(form.whatsapp);
    const instagram = cleanIg(form.instagram);
    if (!instagram) return setError('Ingresá tu usuario de Instagram.');
    if (whatsapp.length < 10) return setError('Ingresá tu WhatsApp con código de país (ej: 5491122334455).');
    if (!form.instruments.length) return setError('Elegí al menos un instrumento.');
    if (!form.zone) return setError('Elegí tu barrio o zona.');
    setBusy(true);
    try {
      await saveProfile(user.uid, { name: form.name.trim(), instagram, whatsapp, instruments: form.instruments, zone: form.zone }, isNew);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <div className="app">
      <main className="content">
        <h1>{isNew ? 'Armá tu perfil' : 'Editar perfil'}</h1>
        <p className="muted">Menos de 30 segundos. Tu WhatsApp solo se comparte con la otra parte cuando se confirma un turno.</p>
        <form onSubmit={submit} className="form">
          <label>Nombre artístico o real<input value={form.name} onChange={set('name')} required /></label>
          <label>Instagram<input placeholder="@tuusuario" value={form.instagram} onChange={set('instagram')} required /></label>
          <label>WhatsApp (con código de país)<input inputMode="numeric" placeholder="5491122334455" value={form.whatsapp} onChange={set('whatsapp')} required /></label>
          <label>Barrio / zona
            <select value={form.zone} onChange={set('zone')} required>
              <option value="">Elegí…</option>
              {ZONES.map((z) => <option key={z}>{z}</option>)}
            </select>
          </label>
          <div>
            <span className="label-text">Instrumento(s)</span>
            <div className="tags">
              {INSTRUMENTS.map((i) => (
                <button type="button" key={i} className={`tag tag-btn ${form.instruments.includes(i) ? 'on' : ''}`} onClick={() => toggleInstrument(i)}>{i}</button>
              ))}
            </div>
          </div>
          {error && <p className="error">{error}</p>}
          <button className="btn btn-big" disabled={busy}>{busy ? 'Guardando…' : 'Guardar y entrar'}</button>
        </form>
      </main>
    </div>
  );
}
