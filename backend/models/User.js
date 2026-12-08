const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, select: false },
  phone: { type: String, required: true, match: /^\d{10}$/ },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
}, { timestamps: true, collection: 'User' });

module.exports = mongoose.model('User', schema);
