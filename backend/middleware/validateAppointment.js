const mongoose = require('mongoose');
const { timeSlots, visitTypes, clinicToday } = require('../appointmentRules');

module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const reject = (message) => res.status(400).json({ success: false, message });

  if (!mongoose.isObjectIdOrHexString(doctorId)) return reject('Select a valid doctor.');
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return reject('Enter a valid appointment date (YYYY-MM-DD).');
  }

  const appointmentDate = new Date(date + 'T00:00:00.000Z');
  if (Number.isNaN(+appointmentDate) || appointmentDate.toISOString().slice(0, 10) !== date || appointmentDate < clinicToday()) {
    return reject('Choose a valid date on or after today.');
  }
  if (!timeSlots.includes(timeSlot)) return reject('Select one of the listed time slots.');
  if (!visitTypes.includes(visitType)) return reject('Select in-person or video.');

  req.appointmentInput = { doctorId, date: appointmentDate, timeSlot, visitType };
  next();
};
