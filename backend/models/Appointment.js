const mongoose = require('mongoose');
const { timeSlots, visitTypes, statuses, blockingStatuses } = require('../appointmentRules');

const schema = new mongoose.Schema({
  appointmentNo: { type: String, required: true, unique: true },
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, enum: timeSlots, required: true },
  visitType: { type: String, enum: visitTypes, default: 'in-person' },
  fee: { type: Number, required: true, min: 0 },
  status: { type: String, enum: statuses, default: 'booked' },
  protectPatientSlot: { type: Boolean, select: false },
}, { timestamps: true, collection: 'Appointment' });

schema.index({ doctorId: 1, date: 1, timeSlot: 1 }, {
  unique: true,
  partialFilterExpression: { status: { $in: blockingStatuses } },
});
schema.index({ patientId: 1, date: -1 });
// Apply uniqueness to new bookings. The booking lookup also checks older records
// so existing overlaps can be preserved without allowing new ones.
schema.index({ patientId: 1, date: 1, timeSlot: 1 }, {
  unique: true,
  partialFilterExpression: { protectPatientSlot: true, status: { $in: blockingStatuses } },
});

module.exports = mongoose.model('Appointment', schema);
