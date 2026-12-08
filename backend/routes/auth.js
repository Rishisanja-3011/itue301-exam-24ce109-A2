const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role };
}

router.post('/register', async (req, res) => {
  const fields = req.body || {};
  const name = typeof fields.name === 'string' ? fields.name.trim() : '';
  const email = typeof fields.email === 'string' ? fields.email.trim().toLowerCase() : '';
  const { password, phone } = fields;
  const errors = [];
  if (name.length < 2 || name.length > 80 || !/^[\p{L}][\p{L}\p{M} .'’\-]*$/u.test(name)) {
    errors.push('Enter a full name of 2–80 characters using letters, spaces, periods, apostrophes, or hyphens.');
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Enter a valid email address.');
  }
  if (typeof phone !== 'string' || !/^\d{10}$/.test(phone)) {
    errors.push('Enter a phone number with exactly 10 digits.');
  }
  if (typeof password !== 'string' || !password.trim() || password.length < 8 || Buffer.byteLength(password) > 72) {
    errors.push('Enter a password with at least 8 characters and no more than 72 bytes.');
  }
  if (errors.length) return res.status(400).json({ success: false, message: 'Check your registration details.', errors });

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
