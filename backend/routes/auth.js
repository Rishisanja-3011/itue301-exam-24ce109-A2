const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role };
}

router.post('/register', async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (typeof name !== 'string' || typeof email !== 'string' || typeof phone !== 'string' ||
      typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({
      success: false,
      message: 'Enter your name, email, phone, and a password of at least 8 characters and at most 72 bytes.',
    });
  }
  const user = await User.create({ name, email, phone, password: await bcrypt.hash(password, 12) });
  res.status(201).json({ success: true, user: publicUser(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ success: false, message: 'Enter your email and password.' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
  }

  const claims = { id: user.id, role: user.role };
  if (user.role === 'doctor' && user.doctorId) claims.doctorId = user.doctorId.toString();
  const token = jwt.sign(claims, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, token, user: publicUser(user) });
});

module.exports = router;
