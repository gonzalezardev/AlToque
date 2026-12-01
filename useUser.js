import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase.js';

const cache = new Map();

export function useUser(uid) {
  const [user, setUser] = useState(cache.get(uid) || null);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    getDoc(doc(db, 'users', uid))
      .then((s) => {
        if (!alive) return;
        const v = s.exists() ? { id: s.id, ...s.data() } : null;
        cache.set(uid, v);
        setUser(v);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [uid]);
  return user;
}
