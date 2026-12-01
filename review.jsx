export function StarRatingInput({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Puntaje">
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} className={n <= value ? 'on' : ''} onClick={() => onChange(n)} aria-label={`${n} estrellas`}>
          ★
        </button>
      ))}
    </div>
  );
}

export function RoleTagSelector({ options, selected, onChange }) {
  const toggle = (id) =>
    onChange(selected.includes(id) ? selected.filter((t) => t !== id) : [...selected, id]);
  return (
    <div className="tags">
      {options.map((o) => (
        <button type="button" key={o.id} className={`tag tag-btn ${selected.includes(o.id) ? 'on' : ''}`} onClick={() => toggle(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function NoShowReportCheckbox({ checked, onChange }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>Reportar ausencia sin aviso o cancelación sobre la hora (suma 1 strike a la otra parte)</span>
    </label>
  );
}

export function BlindReviewNotice() {
  return (
    <div className="notice">
      🙈 Reseña a ciegas: no vas a ver la calificación de la otra parte (ni ella la tuya) hasta que ambos hayan
      calificado o pasen 48 hs desde el turno.
    </div>
  );
}
