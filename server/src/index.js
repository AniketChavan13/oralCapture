require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User } = require('./models');
const { randomSecret } = require('./totp');

const DEMO = process.env.DEMO === '1'; // local demo shortcuts: seeded demo user + on-screen MFA code
if (process.env.NODE_ENV === 'production' && (DEMO || !process.env.JWT_SECRET || process.env.JWT_SECRET === 'change-me')) {
  console.error('Refusing to start: in production set a strong JWT_SECRET and remove DEMO=1.');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json({ limit: '8mb' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/captures', require('./routes/captures'));
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// One-server deployment: if the client was built (npm run build in client/), serve it from here
const dist = path.join(__dirname, '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => (req.method === 'GET' && !req.path.startsWith('/api') ? res.sendFile(path.join(dist, 'index.html')) : next()));
}

// Express 5 forwards rejected promises from async handlers here
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });
process.on('unhandledRejection', (e) => console.error('unhandledRejection', e));

async function seedFirstUser() {
  if (await User.exists({})) return;
  if (DEMO) {
    await User.create({ email: 'staff@clinic.org', passwordHash: await bcrypt.hash('Clinic@123', 10), totpSecret: 'JBSWY3DPEHPK3PXP' });
    return console.log('DEMO MODE: seeded staff@clinic.org / Clinic@123 (TOTP secret JBSWY3DPEHPK3PXP)');
  }
  const { SEED_EMAIL, SEED_PASSWORD } = process.env;
  if (!SEED_EMAIL || !SEED_PASSWORD) return console.warn('No users yet. Set SEED_EMAIL and SEED_PASSWORD once (optionally SEED_TOTP_SECRET) to create the first account.');
  const totpSecret = process.env.SEED_TOTP_SECRET || randomSecret();
  await User.create({ email: SEED_EMAIL, passwordHash: await bcrypt.hash(SEED_PASSWORD, 10), totpSecret });
  console.log(`Created ${SEED_EMAIL}. Add this secret to your authenticator app (shown once): ${totpSecret}`);
}

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/oral_capture')
  .then(seedFirstUser)
  .then(() => app.listen(process.env.PORT || 5000, () => console.log(`API on http://localhost:${process.env.PORT || 5000}${DEMO ? ' (demo mode ON)' : ''}`)))
  .catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
