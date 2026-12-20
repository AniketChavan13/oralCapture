
# Oral Capture (MERN)

Mobile-first web app for screening staff: sign in with email + authenticator code, identify the visit (QR or chart number), pick the oral site and answer 3 questions, take a photo in-app, preview or retake it, and upload it. Capture tool only, no AI diagnosis, no patient name or demographics.

**Stack:** MongoDB + Mongoose, Express 5, React 18 (Vite), Bootstrap 5, Node 18+.


## Run locally
Needs Node 18+ and MongoDB on `localhost:27017` (or an Atlas URI in `MONGO_URI`).

```bash
# terminal 1: API on :5000
cd server && cp .env.example .env && npm install && npm start

# terminal 2: client on :5173
cd client && npm install && npm run dev
```
Open http://localhost:5173. `.env.example` has `DEMO=1`, which seeds `staff@clinic.org` / `Clinic@123` and shows the MFA code on screen. **Demo mode is for local use only.** You can also add secret `JBSWY3DPEHPK3PXP` to an authenticator app.

## Deploy with HTTPS (one service + MongoDB Atlas)
The camera and QR scanner only work on HTTPS (or localhost), so deploy behind HTTPS. Render, Railway and similar hosts provide it automatically.
1. Create a free MongoDB Atlas cluster and copy its connection string.
2. Create a web service from this repo (e.g. on Render):
   - Build command: `cd client && npm install && npm run build && cd ../server && npm install`
   - Start command: `cd server && npm start`
3. Environment variables: `NODE_ENV=production`, `MONGO_URI=<atlas string>`, `JWT_SECRET=<long random string>`, `SEED_EMAIL`, `SEED_PASSWORD`. Do **not** set `DEMO`.
4. First start creates the account and prints a TOTP secret once in the logs. Add it to your authenticator app, then delete `SEED_EMAIL`/`SEED_PASSWORD`.

In production the server refuses to start if `DEMO=1` or `JWT_SECRET` is missing, and the demo code endpoint returns 404. The Express server serves the built client, so there is a single URL.

## Test checklist
- **QR on a real phone:** open the HTTPS deployment (or run `npx ngrok http 5173` locally), allow the camera on the Find visit screen, scan a QR code containing a chart number such as `48291`. It should jump to the site screen.
- **Offline upload:** capture a photo, then in Chrome DevTools > Network choose "Offline" before pressing "Use this photo". The upload screen shows the offline queue and the error. Switch back to "No throttling": it uploads within a few seconds and the status turns green.
- **Camera permission:** block the camera in the address bar settings, reload, and check the red message and Retry button on the visit and capture screens.
- **Saved data:** MongoDB `captures` collection, or `GET /api/captures` with the bearer token.

## Structure
| Screen | File | API |
|---|---|---|
| Sign in + MFA | `client/src/screens/Login.jsx` | `POST /api/auth/login`, `/api/auth/mfa` |
| Find visit (QR / chart no.) | `Scan.jsx` | none |
| Select site + questions | `SiteMap.jsx` | none |
| Capture, preview, retake | `Camera.jsx` | none (on device) |
| Privacy + upload status | `Sync.jsx`, `queue.js` | `POST /api/captures` |

Server: `server/src/models.js` (User, Capture, Audit), `routes/auth.js`, `routes/captures.js`, `totp.js` (RFC 6238, verified against the RFC test vector).

## Decisions
- Two-token login: the password step returns a 5-minute token usable only for MFA; MFA returns the 12-hour session token. Logout clears it.
- Photos are re-encoded through a canvas (drops EXIF/GPS/device/time) and the server rejects any JPEG with EXIF. The chart number lives in the database record, never in the image.
- Upload is idempotent on the random `PS-XXXXX` code, so retries never duplicate. The offline queue is AES-GCM encrypted in IndexedDB with a non-extractable key and is deleted only after the server confirms.
- QR scanning uses the native `BarcodeDetector` when present and `jsqr` elsewhere. The face check uses the browser `FaceDetector` where it exists (mainly Android Chrome); otherwise the screen says staff must confirm.

## Known gaps
No login rate limiting, a single account, no automated tests, images stored in MongoDB (use object storage at scale), and queued photos stay encrypted on the device after logout until the next login uploads them.
