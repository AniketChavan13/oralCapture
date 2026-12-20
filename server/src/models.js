const { Schema, model } = require('mongoose');

const User = model('User', new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  totpSecret: { type: String, required: true },
  role: { type: String, default: 'Screening Staff' },
}));

const SITES = ['Tongue Top', 'Tongue Left', 'Tongue Right', 'Tongue Under', 'Cheek Left', 'Cheek Right', 'Palate', 'Upper Lip', 'Lower Lip', 'Floor / Gum'];

const Capture = model('Capture', new Schema({
  code: { type: String, required: true, unique: true, match: /^PS-[A-Z0-9]{5}$/ }, // random code, doubles as idempotency key
  chart: { type: String, default: '' },
  site: { type: String, enum: SITES, required: true },
  answers: { type: [Boolean], validate: (a) => a.length === 3 },
  image: { type: Buffer, required: true },
  uploadedBy: { type: String },
}, { timestamps: true }));

const Audit = model('Audit', new Schema({
  event: String, code: String, site: String, actor: String,
}, { timestamps: { createdAt: 'at', updatedAt: false } }));

module.exports = { User, Capture, Audit, SITES };
