const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  specialization: { type: String, required: true, trim: true },
  consultationFee: { type: Number, required: true, min: 100, max: 5000 },
  isAvailable: { type: Boolean, default: true },
}, { timestamps: true, collection: 'Doctor' });

module.exports = mongoose.model('Doctor', schema);
