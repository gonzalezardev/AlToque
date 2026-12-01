import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase.js';
import { useAuth } from '../AuthContext.jsx';
import { ConductTags, ProfileHeader, RatingSummary, ReviewList, StrikeWarning } from '../components/profile.jsx';

export default function Profile() {
  const { uid } = useParams();
  const { user, logout } = useAuth();
  const [p, setP] = useState(undefined);
  const [reviews, setReviews] = useState([]);

  useEffect(() => onSnapshot(doc(db, 'users', uid), (s) => setP(s.exists() ? { id: s.id, ...s.data() } : null)), [uid]);
  useEffect(
    () =>
      onSnapshot(query(collection(db, 'reviews'), where('toUserId', '==', uid), where('isVisible', '==', true)), (s) =>
        setReviews(
          s.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
        )
      ),
    [uid]
  );

  if (p === undefined) return <div className="center"><div className="spinner" /></div>;
  if (p === null) return <p className="muted center-text">Este perfil no existe.</p>;

  return (
    <>
      <ProfileHeader p={p} own={user.uid === uid} onLogout={logout} />
      <StrikeWarning p={p} />
      <RatingSummary p={p} />
      <ConductTags tagsCount={p.tagsCount} />
      <ReviewList reviews={reviews} />
    </>
  );
}
