import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../AuthContext.jsx';
import { useUser } from '../hooks/useUser.js';
import { submitReview } from '../lib/api.js';
import { BAND_TO_MUSICIAN_TAGS, MUSICIAN_TO_BAND_TAGS } from '../lib/constants.js';
import { errMsg, isPast } from '../lib/helpers.js';
import { BlindReviewNotice, NoShowReportCheckbox, RoleTagSelector, StarRatingInput } from '../components/review.jsx';

export default function Rate() {
  const { slotId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [slot, setSlot] = useState(undefined);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState([]);
  const [noShow, setNoShow] = useState(false);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getDoc(doc(db, 'slots', slotId))
      .then((s) => setSlot(s.exists() ? { id: s.id, ...s.data() } : null))
      .catch(() => setSlot(null));
  }, [slotId]);

  const isBand = slot?.creatorId === user.uid;
  const toUid = slot ? (isBand ? slot.confirmedMusicianId : slot.creatorId) : null;
  const target = useUser(toUid);

  if (slot === undefined) return <div className="center"><div className="spinner" /></div>;

  const participant = slot && (isBand || slot.confirmedMusicianId === user.uid);
  const blocked =
    !slot || !participant ? 'No podés calificar este turno.'
    : slot.status !== 'confirmed' ? 'Solo se califican turnos confirmados.'
    : !isPast(slot.dateTime) ? 'La calificación se habilita pasada la fecha y hora del turno.'
    : (slot.reviewedBy || []).includes(user.uid) ? 'Ya calificaste este turno.'
    : '';

  if (blocked) {
    return (
      <>
        <h1>Calificar</h1>
        <p className="muted">{blocked}</p>
        <Link className="btn btn-ghost" to="/mis-turnos">Volver</Link>
      </>
    );
  }

  const options = isBand ? BAND_TO_MUSICIAN_TAGS : MUSICIAN_TO_BAND_TAGS;

  const submit = async (e) => {
    e.preventDefault();
    if (!stars) return setError('Elegí un puntaje de 1 a 5 estrellas.');
    setBusy(true);
    setError('');
    try {
      await submitReview({
        slot, fromUid: user.uid, role: isBand ? 'band' : 'musician', toUid,
        stars, tags, noShow, comment: comment.trim(),
      });
      navigate('/mis-turnos');
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Calificar {isBand ? 'al músico' : 'a la banda'}</h1>
      <p className="muted">{target ? target.name : '...'} · {slot.bandName}</p>
      <BlindReviewNotice />
      <form onSubmit={submit} className="form">
        <StarRatingInput value={stars} onChange={setStars} />
        <RoleTagSelector options={options} selected={tags} onChange={setTags} />
        <label>Comentario (opcional)<textarea rows="3" value={comment} onChange={(e) => setComment(e.target.value)} /></label>
        <NoShowReportCheckbox checked={noShow} onChange={setNoShow} />
        {error && <p className="error">{error}</p>}
        <button className="btn btn-big" disabled={busy}>{busy ? 'Enviando…' : 'Enviar calificación'}</button>
      </form>
    </>
  );
}
