import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import AppointmentCard, { statusLabels } from '../components/AppointmentCard';

const refreshInterval = 5000;

export default function MyAppointmentsPage() {
  const { token, role, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(role === 'patient');
  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [status, setStatus] = useState('All');
  const [visitType, setVisitType] = useState('All');

  useEffect(() => {
    if (role !== 'patient') return;
    const controller = new AbortController();
    let timer;

    async function loadAppointments() {
      try {
        const { appointments } = await api('/appointments/my', { token, signal: controller.signal });
        // A poll may finish after a cancellation update already reached the UI.
        setAppointments((current) => {
          const byId = new Map(current.map((appointment) => [appointment._id, appointment]));
          return appointments.map((appointment) => {
            const previous = byId.get(appointment._id);
            return previous?.updatedAt > appointment.updatedAt ? previous : appointment;
          });
        });
        setError('');
      } catch (failure) {
        if (controller.signal.aborted) return;
        if (failure.status === 401) {
          controller.abort();
          logout();
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          timer = setTimeout(loadAppointments, refreshInterval);
        }
      }
    }

    loadAppointments();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [token, role, logout]);

  async function cancel(appointmentNo) {
    setCancelError('');
    const current = appointments.find((appointment) => appointment.appointmentNo === appointmentNo);
    try {
      const { appointment } = await api(`/appointments/${current._id}/cancel`, { method: 'PATCH', token });
      setAppointments((previous) => previous.map((item) => item._id === appointment._id ? appointment : item));
    } catch (failure) {
      if (failure.status === 401) logout();
      else setCancelError(failure.message);
    }
  }

  const filtered = appointments.filter((appointment) =>
    (status === 'All' || appointment.status === status) &&
    (visitType === 'All' || appointment.visitType === visitType),
  );

  return (
    <section className="appointments-page" aria-labelledby="appointments-heading">
      <div className="page-heading appointment-heading">
        <h1 id="appointments-heading">My appointments</h1>
        {role === 'patient' && <Link className="button primary" to="/book">Book a visit</Link>}
      </div>
      {role !== 'patient' ? <p className="message">Appointments are available to patient accounts.</p> : <>
        <div className="appointment-toolbar">
          <div className="filters" role="group" aria-label="Filter appointments">
            <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option>All</option>
              {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label>Visit type<select value={visitType} onChange={(event) => setVisitType(event.target.value)}>
              <option>All</option><option value="in-person">In person</option><option value="video">Video</option>
            </select></label>
          </div>
          {!loading && !error && (
            <p className="appointment-count" role="status">
              {filtered.length} {filtered.length === 1 ? 'appointment' : 'appointments'}
            </p>
          )}
        </div>
        {loading && <p role="status">Loading your appointments…</p>}
        {error && <p className="message error" role="alert">{error}</p>}
        {cancelError && <p className="message error" role="alert">{cancelError}</p>}
        {!loading && !error && filtered.length === 0 && <p className="panel empty">{appointments.length ? 'No appointments match these filters.' : 'You have no appointments yet.'}</p>}
        <div className="appointment-list">
          {filtered.map((appointment) => <AppointmentCard key={appointment._id}
            appointmentNo={appointment.appointmentNo} doctorName={appointment.doctorId?.name || 'Doctor unavailable'}
            date={appointment.date} timeSlot={appointment.timeSlot} visitType={appointment.visitType}
            status={appointment.status} fee={appointment.fee} onCancel={cancel} />)}
        </div>
      </>}
    </section>
  );
}
