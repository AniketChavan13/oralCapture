const router = require('express').Router();
const { Capture, Audit } = require('../models');
const { requireAuth } = require('../auth');

router.use(requireAuth('session'));

router.post('/', async (req, res) => {
  const { code, chart, site, answers, image } = req.body || {};
  const img = Buffer.from(String(image || '').replace(/^data:image\/jpeg;base64,/, ''), 'base64');
  if (img.length < 100 || img[0] !== 0xff || img[1] !== 0xd8) return res.status(400).json({ error: 'Image must be a JPEG' });
  if (img.subarray(0, 4096).includes('Exif')) return res.status(400).json({ error: 'Image still contains EXIF metadata' });
  if (!Array.isArray(answers) || answers.some((a) => typeof a !== 'boolean')) return res.status(400).json({ error: 'Need 3 yes/no answers' });

  // Idempotent: a retry after a flaky connection returns success instead of creating a second record
  if (await Capture.exists({ code })) return res.json({ ok: true, duplicate: true, code });
  try {
    await Capture.create({ code, chart: String(chart || ''), site, answers, image: img, uploadedBy: req.user.email });
  } catch (e) {
    if (e.name === 'ValidationError') return res.status(400).json({ error: Object.values(e.errors)[0].message });
    throw e;
  }
  await Audit.create({ event: 'CAPTURE_UPLOAD', code, site, actor: req.user.email });
  res.status(201).json({ ok: true, code });
});

router.get('/', async (_req, res) => {
  res.json({
    captures: await Capture.find({}, '-image').sort('-createdAt').limit(100),
    audit: await Audit.find().sort('-at').limit(50),
  });
});

router.get('/:code/image', async (req, res) => {
  const c = await Capture.findOne({ code: req.params.code }, 'image');
  if (!c) return res.status(404).json({ error: 'Not found' });
  res.type('image/jpeg').send(c.image);
});

module.exports = router;
