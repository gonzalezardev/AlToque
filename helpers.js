export const cleanIg = (s) =>
  (s || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
    .replace(/^@+/, '')
    .replace(/[/?].*$/, '');

export const onlyDigits = (s) => (s || '').replace(/\D/g, '');

export const toDate = (ts) => (ts?.toDate ? ts.toDate() : new Date(ts));

export const fmtDateTime = (ts) =>
  toDate(ts).toLocaleString('es-AR', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }) + ' hs';

export const isPast = (ts) => toDate(ts).getTime() < Date.now();

export const isSuspended = (p) =>
  !!p?.suspendedUntil && toDate(p.suspendedUntil).getTime() > Date.now();

export const waLink = (number, text) =>
  `https://wa.me/${onlyDigits(number)}?text=${encodeURIComponent(text)}`;

export const money = (n) => `$${Number(n).toLocaleString('es-AR')}`;

export const errMsg = (e) =>
  e?.code === 'permission-denied'
    ? 'No tenés permiso para hacer esto (¿tu cuenta está suspendida o el turno ya cambió?).'
    : e?.message || 'Ocurrió un error. Probá de nuevo.';
