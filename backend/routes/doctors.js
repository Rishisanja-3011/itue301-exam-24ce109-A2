const express = require('express');
const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();
const cache = new NodeCache({ stdTTL: 60 });
const key = 'doctors:all';
let cacheVersion = 0;

function invalidateDoctorList() {
  cacheVersion += 1;
  cache.del(key);
}

router.get('/', async (req, res) => {
  const cached = cache.get(key);
  if (cached) return res.set('X-Cache', 'HIT').json({ success: true, doctors: cached });

  const version = cacheVersion;
  const doctors = await Doctor.find().select('name specialization consultationFee isAvailable').sort('name').lean();
  if (version === cacheVersion) cache.set(key, doctors);
  res.set('X-Cache', 'MISS').json({ success: true, doctors });
});

router.patch('/:id', authGuard, authorize('doctor'), async (req, res) => {
  if (req.user.doctorId && req.user.doctorId !== req.params.id.toLowerCase()) {
    return res.status(403).json({ success: false, message: 'You can only change your own availability.' });
  }

  const doctor = await Doctor.findByIdAndUpdate(
    req.params.id,
    [{ $set: { isAvailable: { $not: ['$isAvailable'] } } }],
    { new: true },
  );
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });

  invalidateDoctorList();
  res.json({ success: true, doctor });
});

router.patch('/:id/settings', authGuard, authorize('admin'), async (req, res) => {
  const { consultationFee, isAvailable } = req.body || {};
  const changes = {};
  if (consultationFee !== undefined) {
    if (!Number.isFinite(consultationFee) || consultationFee < 100 || consultationFee > 5000) {
      return res.status(400).json({ success: false, message: 'Enter a consultation fee from ₹100 to ₹5,000.' });
    }
    changes.consultationFee = consultationFee;
  }
  if (isAvailable !== undefined) {
    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Availability must be true or false.' });
    }
    changes.isAvailable = isAvailable;
  }
  if (!Object.keys(changes).length) {
    return res.status(400).json({ success: false, message: 'Provide a consultation fee or availability to update.' });
  }

  const doctor = await Doctor.findByIdAndUpdate(
    req.params.id, { $set: changes }, { new: true, runValidators: true },
  );
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });

  invalidateDoctorList();
  res.json({ success: true, doctor });
});

module.exports = router;
