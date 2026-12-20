// RFC 6238 TOTP (SHA-1, 6 digits, 30s) using only node:crypto
const crypto = require('crypto');
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; // base32 alphabet

function totp(secret, t = Date.now()) {
  let bits = '';
  for (const c of secret) bits += A.indexOf(c).toString(2).padStart(5, '0');
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = crypto.createHmac('sha1', key).update(buf).digest();
  const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0');
}
const verifyTotp = (secret, code) => [-30000, 0, 30000].some((d) => totp(secret, Date.now() + d) === code);

function randomSecret() { // 20 random bytes -> 32 base32 chars
  let bits = '';
  for (const x of crypto.randomBytes(20)) bits += x.toString(2).padStart(8, '0');
  return bits.match(/.{5}/g).map((c) => A[parseInt(c, 2)]).join('');
}

module.exports = { totp, verifyTotp, randomSecret };
