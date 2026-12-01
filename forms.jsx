export function ModeSelector({ value, onChange }) {
  return (
    <div className="mode-selector">
      <button type="button" className={value === 'ensayo' ? 'on ensayo' : ''} onClick={() => onChange('ensayo')}>
        <strong>🎸 Ensayo</strong>
        <small>Sala cubierta (Gratis). Probar química sin compromiso.</small>
      </button>
      <button type="button" className={value === 'sos' ? 'on sos' : ''} onClick={() => onChange('sos')}>
        <strong>🚨 Urgencia / SOS</strong>
        <small>Reemplazo pago + sala cubierta.</small>
      </button>
    </div>
  );
}

export function DateTimePicker({ date, time, onDate, onTime }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="row gap">
      <input type="date" min={today} value={date} onChange={(e) => onDate(e.target.value)} required />
      <input type="time" value={time} onChange={(e) => onTime(e.target.value)} required />
    </div>
  );
}
