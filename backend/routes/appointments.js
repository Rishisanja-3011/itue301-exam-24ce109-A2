const express = require('express');
const { randomUUID } = require('node:crypto');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const { visitStages, blockingStatuses, clinicToday } = require('../appointmentRules');

const router = express.Router();
const activeVisitStages = visitStages.slice(0, -1);

async function patientConflictMessage(filter) {
  const booking = await Appointment.findOne(filter).select('doctorId').populate('doctorId', 'name').lean();
  if (!booking) return null;

  const name = booking.doctorId?.name;
  return name ? `You already have a booking with ${name} at this time.` :
    'You already have a booking at this time.';
}

router.post('/', authGuard, authorize('patient'), validateAppointment, async (req, res) => {
  const { doctorId, date, timeSlot, visitType } = req.appointmentInput;
  const slot = { date, timeSlot, status: { $in: blockingStatuses } };
  const patientSlot = { ...slot, patientId: req.user.id };
  const [doctor, conflict] = await Promise.all([Doctor.findById(doctorId), patientConflictMessage(patientSlot)]);
  if (!doctor?.isAvailable) {
    return res.status(400).json({ success: false, message: 'This doctor is unavailable.' });
  }
  if (conflict) return res.status(409).json({ success: false, message: conflict });

  const clash = await Appointment.exists({ ...slot, doctorId });
  if (clash) return res.status(409).json({ success: false, message: 'That time slot is already booked.' });

  let appointment;
  try {
    appointment = await Appointment.create({
      ...req.appointmentInput,
      appointmentNo: `MS-${randomUUID()}`,
      patientId: req.user.id,
      fee: visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee,
      protectPatientSlot: true,
    });
  } catch (error) {
    if (error.code !== 11000 || !error.keyPattern?.timeSlot) throw error;
    const overlap = await patientConflictMessage(patientSlot);
    if (overlap) return res.status(409).json({ success: false, message: overlap });
    throw error;
  }
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo, doctorName: doctor.name, date, timeSlot,
  });
  res.status(201).json({
    success: true,
    appointment: { ...appointment.toObject({ useProjection: true }), doctorName: doctor.name },
  });
});

router.get('/my', authGuard, authorize('patient'), async (req, res) => {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1 }).populate('doctorId', 'name specialization');
  res.json({ success: true, appointments });
});

router.get('/queue', authGuard, authorize('doctor'), async (req, res) => {
  const view = req.query.view ?? 'today';
  const today = clinicToday();
  const views = {
    today: { date: today, status: { $in: activeVisitStages } },
    upcoming: { date: { $gt: today }, status: 'booked' },
    history: { status: { $in: visitStages }, $or: [{ date: { $lt: today } }, { status: 'completed' }] },
  };
  if (typeof view !== 'string' || !Object.hasOwn(views, view)) {
    return res.status(400).json({ success: false, message: 'Choose today, upcoming, or history.' });
  }
  const filter = views[view];
  if (req.user.doctorId) filter.doctorId = req.user.doctorId;
  const direction = view === 'history' ? -1 : 1;
  const appointments = await Appointment.find(filter)
    .select('appointmentNo patientId doctorId date timeSlot visitType status')
    .sort({ date: direction, timeSlot: direction })
    .populate('patientId', 'name')
    .populate('doctorId', 'name');
  res.set('Cache-Control', 'no-store').json({ success: true, appointments });
});

router.patch('/:id/cancel', authGuard, async (req, res) => {
  const current = await Appointment.findById(req.params.id);
  if (!current) return res.status(404).json({ success: false, message: 'Appointment not found.' });
  if (!current.patientId.equals(req.user.id)) {
    return res.status(403).json({ success: false, message: 'You can only cancel your own appointment.' });
  }

  const appointment = await Appointment.findOneAndUpdate(
    { _id: current.id, patientId: req.user.id, status: 'booked' },
    { status: 'cancelled' },
    { new: true },
  ).populate('doctorId', 'name specialization');
  if (!appointment) {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' });
  }
  res.json({ success: true, appointment });
});

router.patch('/:id/status', authGuard, authorize('doctor'), async (req, res) => {
  const status = req.body?.status;
  const index = visitStages.indexOf(status);
  if (index < 1) return res.status(400).json({ success: false, message: 'Select a valid next status.' });

  const filter = { _id: req.params.id };
  if (req.user.doctorId) filter.doctorId = req.user.doctorId;
  const today = clinicToday();
  const appointment = await Appointment.findOneAndUpdate(
    { ...filter, date: today, status: visitStages[index - 1] },
    { status },
    { new: true },
  );
  if (appointment) return res.json({ success: true, appointment });
  const existing = await Appointment.findOne(filter).select('date').lean();
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' });
  }
  if (existing.date?.getTime() !== today.getTime()) {
    return res.status(400).json({ success: false, message: 'Only appointments scheduled for today can be updated.' });
  }
  res.status(400).json({ success: false, message: 'Appointments must move forward one stage at a time.' });
});

module.exports = router;
