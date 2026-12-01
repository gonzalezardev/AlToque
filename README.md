# AlToque — "Sin vueltas. Sin chat. Solo tocar."

MVP v1.0 · React + Vite + React Router + Firebase (Auth Google, Firestore, Hosting) · PWA.

## 1. Configurar Firebase (una sola vez)
1. Creá un proyecto en https://console.firebase.google.com
2. **Authentication → Sign-in method → Google** → habilitar.
   En **Settings → Authorized domains** agregá el dominio de tu IDE online (ej. `*.stackblitz.io`, `*.csb.app`, `*.replit.dev`), si no el login falla.
3. **Firestore Database** → crear base (modo producción) y pegar el contenido de `firestore.rules` en la pestaña *Rules* → Publicar.
4. **Project settings → Your apps → Web (</>)** → copiá la config.
5. Copiá `.env.example` a `.env` y completá los valores (o pegá la config directo en `src/firebase.js`).

## 2. Correr
```bash
npm install
npm run dev
```

## 3. Desplegar
```bash
npm run build
npx firebase-tools login
npx firebase-tools init hosting   # public: dist, SPA: sí  (o editá firebase.json que ya viene listo)
npx firebase-tools deploy --only hosting,firestore:rules
```

## Estructura
- `src/pages`: Login, Onboarding (perfil), Feed (`/`), Publish (`/publicar`), MyTurns (`/mis-turnos`), Profile (`/perfil/:uid`), Rate (`/calificar/:slotId`).
- `src/components`: BottomNav, slots (SlotCard, FilterBar, ModeToggle, InstagramBadge), forms (ModeSelector, DateTimePicker), turnos (ApplicantCard, ConfirmModal, WhatsAppUnlockButton), profile (ProfileHeader, RatingSummary, ConductTags, StrikeWarning, ReviewList), review (StarRatingInput, RoleTagSelector, NoShowReportCheckbox, BlindReviewNotice).
- `src/lib/api.js`: publicar, postularse, aceptar (transacción), reseñas a ciegas y strikes.
- `firestore.rules`: privacidad del WhatsApp, suspensiones y reseñas a ciegas.

## Cómo se protege el WhatsApp
El número NO está en `users/{uid}`. Vive en `users/{uid}/private/contact` (solo el dueño) y se copia a
`slots/{slotId}/private/{uid}` al publicar/postularse. Las reglas solo permiten leer esa copia a la otra parte
**cuando el turno está `confirmed`**.

## Limitaciones conocidas del MVP (para v1.1)
- Reputación y strikes se recalculan **del lado cliente** (las reglas lo permiten de forma acotada, pero un usuario
  malicioso podría tocar esos campos). Lo correcto es moverlo a **Cloud Functions** (plan Blaze).
- La revelación de reseñas a las 48 hs es "perezosa": ocurre cuando el autor vuelve a abrir *Mis turnos*.
  Con Cloud Functions + Scheduler se hace en forma automática.
- El estado `completed` del turno no se escribe: se deduce por la fecha.
