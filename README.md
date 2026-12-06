# HBPlus Domain Access Platform

Cross-platform Google sign-in app for Expo / React Native / React Native Web, with a Node.js + Express API and Firebase Authentication + Firestore.

## Features
- Google OAuth login on Android, iOS and web
- Only verified `@hbplus.fit` email addresses are accepted
- Protected dashboard and logout
- Backend-issued JWT session (HTTP-only cookie on web; SecureStore token on mobile)
- Firebase Admin verifies the Firebase ID token before issuing a session
- Firestore user profiles and Admin/User roles
- Responsive UI, loading and error states

## Architecture
- `frontend/`: Expo app (JavaScript), also runs in a browser with React Native Web
- `backend/`: Express API, Firebase Admin, JWT session handling
- Firebase Authentication: Google provider
- Firestore: user profiles / roles

## 1. Prerequisites
- Node.js 20+
- npm
- A Firebase project
- Google OAuth client IDs for Web, Android and iOS as applicable
- Expo Go for quick testing, or development builds for native Google OAuth

## 2. Firebase setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web app and copy its Firebase config.
3. In **Authentication → Sign-in method**, enable **Google**.
4. In **Authentication → Settings → Authorized domains**, add `localhost` and your deployed web domain.
5. Create a Firestore database.
6. In **Project settings → Service accounts**, generate a private key JSON. Keep it secret; never commit it.
7. In Google Cloud Console, configure OAuth consent screen and create OAuth client IDs:
   - Web client: add `http://localhost:8081` and your deployed domain to Authorized JavaScript origins.
   - Android client: use your Android application package name and SHA-1 fingerprints.
   - iOS client: use your iOS bundle identifier.
8. For production, configure the relevant redirect URIs/origins and build native apps with the matching OAuth client IDs.

## 3. Configure environment files

### Backend
Copy `backend/.env.example` to `backend/.env` and fill:
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` (paste the private key; preserve `\\n` escapes)
- `JWT_SECRET` (use a long random secret)
- `ADMIN_EMAILS` (comma-separated official email addresses that should receive Admin role)
- `FRONTEND_ORIGIN` (for local web: `http://localhost:8081`)

Example:
```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nYOUR_KEY\\n-----END PRIVATE KEY-----\\n"
JWT_SECRET=replace-with-at-least-32-random-characters
ALLOWED_DOMAIN=hbplus.fit
ADMIN_EMAILS=admin@hbplus.fit
FRONTEND_ORIGIN=http://localhost:8081
PORT=4000
NODE_ENV=development
```

### Frontend
Copy `frontend/.env.example` to `frontend/.env` and fill the Firebase web config and OAuth client IDs:
```env
EXPO_PUBLIC_API_URL=http://localhost:4000
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=...apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=...apps.googleusercontent.com
EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID=...apps.googleusercontent.com
```

The Firebase web config is public client configuration; the service-account private key and JWT secret are backend secrets only.

## 4. Install and run

Terminal 1:
```bash
cd backend
npm install
npm run dev
```

Terminal 2:
```bash
cd frontend
npm install
npx expo start
```
- Press `w` to open web.
- Scan the QR code with Expo Go for mobile (OAuth configuration may require a development build depending on provider/client setup).
- For Android/iOS native production testing, configure app identifiers and use an Expo development build.

## 5. Authentication flow
1. User taps **Continue with Google**.
2. Google returns an ID token to the app.
3. Firebase Authentication signs in with that Google credential.
4. The app obtains a Firebase ID token and sends it to `POST /auth/session`.
5. The backend verifies the Firebase token with Firebase Admin, checks `email_verified`, and checks the exact domain `hbplus.fit`.
6. If valid, the backend creates/updates the Firestore profile and issues a short-lived JWT session.
7. Web receives the JWT in a Secure/HttpOnly cookie; mobile receives it in the response and stores it with Expo SecureStore.
8. Protected API routes validate the session JWT and re-check the domain.

Users outside the allowed domain receive:
`Access restricted. Please login using your official domain email.`

## 6. Role-based access
Set `ADMIN_EMAILS` in backend `.env` to comma-separated official addresses. Those accounts receive the `admin` role. Other permitted accounts receive `user`. The dashboard displays the role. The backend also provides `GET /admin/summary`, protected for admins only.

## 7. Deployment
### Backend
Deploy `backend/` to Render, Railway, Fly.io, or another Node host:
- Build command: `npm install`
- Start command: `npm start`
- Add all backend environment variables.
- Set `FRONTEND_ORIGIN` to your deployed frontend URL.
- Set `NODE_ENV=production`.
- Use HTTPS. Cookie security is enabled in production.

### Frontend (Netlify)
Build from the `frontend/` directory:
- Build command: `npm install && npx expo export --platform web`
- Publish directory: `dist`
- Add all `EXPO_PUBLIC_*` variables in Netlify.
- Set `EXPO_PUBLIC_API_URL` to the deployed backend URL.
- Add the Netlify domain to Firebase Authorized domains and Google OAuth authorized origins.
- Configure backend `FRONTEND_ORIGIN` to the exact Netlify origin.

If frontend and backend are on different sites, browser third-party-cookie restrictions can prevent cookie sessions from working. Prefer deploying them under the same parent domain (for example `app.example.com` and `api.example.com`) or use a same-site reverse proxy. The backend is configured with `SameSite=None; Secure` in production to support cross-site cookie transport where browsers permit it.

## 8. Security notes
- Never put Firebase service-account credentials or `JWT_SECRET` in frontend variables.
- Domain restriction is enforced on the server, not just in UI code.
- Firebase ID tokens are verified server-side; unverified client email text is never trusted.
- JWT is HttpOnly in web cookies; mobile uses SecureStore.
- Use HTTPS in production and rotate secrets if exposed.
- Add rate limiting / monitoring before a public production launch.
- For stronger enterprise access control, consider restricting Google Workspace users through your organization's identity policies too.

## API
- `GET /health`
- `POST /auth/session` — exchange Firebase ID token for app session
- `GET /auth/me` — current session profile
- `POST /auth/logout`
- `GET /admin/summary` — admin-only sample endpoint
