import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { displayDate } from '../components/AppointmentCard';

const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
});

function displayTime(timeSlot) {
  const [hours, minutes] = timeSlot.split(':');
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctorError, setDoctorError] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [visitType, setVisitType] = useState('in-person');
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api('/doctors', { signal: controller.signal })
      .then(({ doctors }) => setDoctors(doctors))
      .catch(() => {
        if (!controller.signal.aborted) setDoctorError('Unable to load doctors. Please try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const doctor = doctors.find(({ _id }) => _id === doctorId);
  const fee = doctor && (visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format();

  async function book(event) {
    event.preventDefault();
    setBooking(true);
    setBookingError('');
    try {
      const { appointment } = await api('/appointments', {
        method: 'POST', token, body: { doctorId, date, timeSlot, visitType },
      });
      setConfirmedAppointment({
        ...appointment,
        doctorName: appointment.doctorName || doctor?.name || 'Doctor unavailable',
      });
    } catch (failure) {
      if (failure.status === 401) logout();
      else setBookingError(failure.message);
    } finally {
      setBooking(false);
    }
  }

  if (confirmedAppointment) {
    const { appointmentNo, doctorName, date, timeSlot, visitType, fee } = confirmedAppointment;
    return (
      <section className="narrow" aria-labelledby="booking-confirmation">
        <div className="page-heading">
          <h1 id="booking-confirmation">Appointment confirmed</h1>
        </div>
        <div className="panel">
          <dl className="confirmation-details">
            <div className="confirmation-reference"><dt>Appointment No.</dt><dd>{appointmentNo}</dd></div>
            <div><dt>Doctor</dt><dd>{doctorName}</dd></div>
            <div><dt>Date</dt><dd><time dateTime={date.slice(0, 10)}>{displayDate(date)}</time></dd></div>
            <div><dt>Time</dt><dd>{displayTime(timeSlot)}</dd></div>
            <div><dt>Visit type</dt><dd>{visitType === 'video' ? 'Video' : 'In person'}</dd></div>
            <div className="confirmation-fee"><dt>Consultation fee</dt><dd>{rupees.format(fee)}</dd></div>
          </dl>
          <Link className="button primary" to="/my-appointments">View my appointments</Link>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="booking-heading">
      <div className="page-heading">
        <h1 id="booking-heading">Book an appointment</h1>
        <p>Select your doctor and a convenient time.</p>
      </div>
      <div className="booking-layout">
        <form className="panel booking-form" onSubmit={book} aria-labelledby="visit-details-heading">
          <h2 id="visit-details-heading">Visit details</h2>
          <label>Doctor
            <select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} required disabled={loading || Boolean(doctorError)}>
              <option value="">{loading ? 'Loading doctors…' : 'Select a doctor'}</option>
              {doctors.map((item) => (
                <option key={item._id} value={item._id} disabled={!item.isAvailable}>
                  {item.name} — {item.specialization} — {rupees.format(item.consultationFee)}
                  {!item.isAvailable && ' · Unavailable'}
                </option>
              ))}
            </select>
          </label>
          <label>Date<input type="date" min={today} value={date} onChange={(event) => setDate(event.target.value)} required /></label>
          <label>Time slot<select value={timeSlot} onChange={(event) => setTimeSlot(event.target.value)} required>
            <option value="">Select a time</option>
            {timeSlots.map((slot) => <option key={slot}>{slot}</option>)}
          </select></label>
          <label>Visit type<select value={visitType} onChange={(event) => setVisitType(event.target.value)}>
            <option value="in-person">In person</option><option value="video">Video consultation</option>
          </select></label>
          {loading && <p role="status">Loading doctors…</p>}
          {(doctorError || bookingError) && <p className="message error" role="alert">{doctorError || bookingError}</p>}
          <button className="button primary" disabled={booking || loading || !doctor?.isAvailable}>
            {booking ? 'Booking…' : 'Confirm booking'}
          </button>
        </form>
        <aside className="panel visit-summary" aria-labelledby="visit-summary-heading">
          <h2 id="visit-summary-heading">Visit summary</h2>
          <p className="visit-summary-doctor">{doctor?.name || 'Choose a doctor'}</p>
          <p className="visit-summary-type">
            {visitType === 'video' ? 'Video consultation · 20% discount' : 'In-person consultation'}
          </p>
          <div className="visit-summary-fee" aria-live="polite" aria-atomic="true">
            <span>Payable fee</span>
            <strong>{doctor ? rupees.format(fee) : '—'}</strong>
          </div>
        </aside>
      </div>
    </section>
  );
}
