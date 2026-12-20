const jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'dev-secret';

const sign = (payload, expiresIn) => jwt.sign(payload, SECRET, { expiresIn });

// purpose separates the short-lived "password ok, MFA pending" token from the full session token
const requireAuth = (purpose = 'session') => (req, res, next) => {
  try {
    const p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET);
    if (p.purpose !== purpose) throw new Error('wrong token');
    req.user = p;
    next();
  } catch {
    res.status(401).json({ error: 'Not signed in' });
  }
};

module.exports = { sign, requireAuth };
