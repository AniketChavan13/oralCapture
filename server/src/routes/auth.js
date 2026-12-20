const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { sign, requireAuth } = require('../auth');
const { totp, verifyTotp } = require('../totp');

// Step 1: email + password -> short-lived MFA token
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  res.json({ pendingToken: sign({ sub: user.id, email: user.email, purpose: 'mfa' }, '5m') });
});

// Step 2: authenticator code -> session token
router.post('/mfa', requireAuth('mfa'), async (req, res) => {
  const user = await User.findById(req.user.sub);
  const { code } = req.body || {};
  if (!user || !/^\d{6}$/.test(code || '') || !verifyTotp(user.totpSecret, code)) {
    return res.status(401).json({ error: 'Invalid 6-digit code' });
  }
  res.json({ token: sign({ sub: user.id, email: user.email, role: user.role, purpose: 'session' }, '12h'), role: user.role });
});

// Demo helper so a reviewer does not need an authenticator app. OFF unless DEMO=1 (never enable on a public deployment).
router.get('/dev-totp', requireAuth('mfa'), async (req, res) => {
  if (process.env.DEMO !== '1') return res.status(404).json({ error: 'Not found' });
  const user = await User.findById(req.user.sub);
  res.json({ code: totp(user.totpSecret) });
});

module.exports = router;
