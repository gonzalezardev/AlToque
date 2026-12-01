import {
  arrayUnion, collection, doc, getDoc, getDocs, query, runTransaction,
  serverTimestamp, Timestamp, where, writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { EMPTY_TAGS_COUNT } from './constants.js';

// ---------- Perfil ----------
export async function saveProfile(uid, data, isNew) {
  const { whatsapp, ...pub } = data;
  const batch = writeBatch(db);
  const userRef = doc(db, 'users', uid);
  if (isNew) {
    batch.set(userRef, {
      uid, ...pub,
      ratingAvg: 0, reviewsCount: 0, tagsCount: EMPTY_TAGS_COUNT,
      strikes: 0, suspendedUntil: null, createdAt: serverTimestamp(),
    });
  } else {
    batch.update(userRef, pub);
  }
  // El WhatsApp vive en una subcolección privada: nunca en el perfil público.
  batch.set(doc(db, 'users', uid, 'private', 'contact'), { whatsapp });
  await batch.commit();
}

export async function getMyWhatsapp(uid) {
  const s = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
  return s.data()?.whatsapp || '';
}

// ---------- Turnos ----------
export async function publishSlot(uid, form) {
  const whatsapp = await getMyWhatsapp(uid);
  if (!whatsapp) throw new Error('Completá tu WhatsApp en tu perfil antes de publicar.');
  const ref = doc(collection(db, 'slots'));
  const sos = form.mode === 'sos';
  const batch = writeBatch(db);
  batch.set(ref, {
    id: ref.id,
    creatorId: uid,
    bandName: form.bandName,
    bandInstagram: form.bandInstagram,
    mode: form.mode,
    instrumentNeeded: form.instrumentNeeded,
    dateTime: Timestamp.fromDate(form.dateTime),
    studioName: form.studioName,
    zone: form.zone,
    costType: sos ? 'paid' : 'covered',
    amount: sos ? Number(form.amount) : 0,
    references: form.references,
    status: 'open',
    confirmedMusicianId: null,
    reviewedBy: [],
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'slots', ref.id, 'private', uid), { whatsapp });
  await batch.commit();
  return ref.id;
}

export async function applyToSlot(slot, uid) {
  const whatsapp = await getMyWhatsapp(uid);
  if (!whatsapp) throw new Error('Completá tu WhatsApp en tu perfil para postularte.');
  const appId = `${slot.id}_${uid}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'applications', appId), {
    id: appId, slotId: slot.id, musicianId: uid, creatorId: slot.creatorId,
    status: 'pending', createdAt: serverTimestamp(),
  });
  // Copia del contacto: solo se habilita a la banda cuando el turno queda confirmado.
  batch.set(doc(db, 'slots', slot.id, 'private', uid), { whatsapp });
  await batch.commit();
}

// Acepta un postulante y rechaza al resto en una sola transacción.
export async function acceptApplicant(slotId, accepted, otherApps) {
  await runTransaction(db, async (tx) => {
    const slotRef = doc(db, 'slots', slotId);
    const snap = await tx.get(slotRef);
    if (!snap.exists() || snap.data().status !== 'open') {
      throw new Error('Este turno ya no está abierto.');
    }
    tx.update(slotRef, { status: 'confirmed', confirmedMusicianId: accepted.musicianId });
    tx.update(doc(db, 'applications', accepted.id), { status: 'accepted' });
    otherApps.forEach((a) => tx.update(doc(db, 'applications', a.id), { status: 'rejected' }));
  });
}

export async function cancelSlot(slotId, pendingApps) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'slots', slotId), { status: 'cancelled' });
  pendingApps.forEach((a) => batch.update(doc(db, 'applications', a.id), { status: 'rejected' }));
  await batch.commit();
}

// ---------- Reseñas a ciegas + strikes ----------
export async function submitReview({ slot, fromUid, role, toUid, stars, tags, noShow, comment }) {
  const reviewId = `${slot.id}_${fromUid}`;
  const batch = writeBatch(db);
  batch.set(doc(db, 'reviews', reviewId), {
    id: reviewId, slotId: slot.id, fromUserId: fromUid, toUserId: toUid,
    reviewerRole: role, stars, tags, noShow, comment, isVisible: false,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'slots', slot.id), { reviewedBy: arrayUnion(fromUid) });
  await batch.commit();
  // Si la otra parte ya calificó, esta reseña se revela en el acto.
  if ((slot.reviewedBy || []).includes(toUid)) await revealReview(reviewId);
}

// Revela una reseña y recalcula promedio, etiquetas y strikes del usuario calificado.
export async function revealReview(reviewId) {
  await runTransaction(db, async (tx) => {
    const rRef = doc(db, 'reviews', reviewId);
    const rSnap = await tx.get(rRef);
    if (!rSnap.exists() || rSnap.data().isVisible) return;
    const r = rSnap.data();

    const uRef = doc(db, 'users', r.toUserId);
    const uSnap = await tx.get(uRef);
    if (!uSnap.exists()) return;
    const u = uSnap.data();

    const count = u.reviewsCount || 0;
    const newCount = count + 1;
    const upd = {
      reviewsCount: newCount,
      ratingAvg: Math.round((((u.ratingAvg || 0) * count + r.stars) / newCount) * 100) / 100,
      tagsCount: { ...EMPTY_TAGS_COUNT, ...(u.tagsCount || {}) },
    };
    r.tags.forEach((t) => { upd.tagsCount[t] = (upd.tagsCount[t] || 0) + 1; });

    if (r.noShow) {
      upd.strikes = (u.strikes || 0) + 1;
      if (upd.strikes >= 2) {
        upd.suspendedUntil = Timestamp.fromMillis(Date.now() + 15 * 24 * 60 * 60 * 1000);
      }
    }
    tx.update(uRef, upd);
    tx.update(rRef, { isVisible: true });
  });
}

// Revela mis reseñas pendientes cuando ambos calificaron o pasaron 48 hs del turno.
export async function revealDueReviews(uid) {
  const snap = await getDocs(
    query(collection(db, 'reviews'), where('fromUserId', '==', uid), where('isVisible', '==', false))
  );
  for (const d of snap.docs) {
    const r = d.data();
    const sSnap = await getDoc(doc(db, 'slots', r.slotId));
    if (!sSnap.exists()) continue;
    const s = sSnap.data();
    const rb = s.reviewedBy || [];
    const both = rb.includes(s.creatorId) && rb.includes(s.confirmedMusicianId);
    const due = Date.now() > s.dateTime.toMillis() + 48 * 60 * 60 * 1000;
    if (both || due) await revealReview(d.id);
  }
}
