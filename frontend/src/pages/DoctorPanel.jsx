import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { displayDate, statusColors, statusLabels, visitStages } from '../components/AppointmentCard';

const visitActions = {
  booked: { label: 'Check in', status: 'checked-in' },
  'checked-in': { label: 'Start consultation', status: 'in-consultation' },
  'in-consultation': { label: 'Complete visit', status: 'completed' },
};

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api('/appointments/queue', { token, signal: controller.signal })
      .then(({ appointments }) => setAppointments(appointments))
      .catch((failure) => {
        if (controller.signal.aborted) return;
        if (failure.status === 401) logout();
        else setError('Unable to load the visit queue. Please try again.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, logout, refreshCount]);

  function refresh() {
    setError('');
    setLoading(true);
    setRefreshCount((count) => count + 1);
  }

  async function advance(appointmentId, status) {
    setError('');
    setNotice('');
    setUpdatingId(appointmentId);
    try {
      const { appointment } = await api(`/appointments/${appointmentId}/status`, {
        method: 'PATCH', token, body: { status },
      });
      setAppointments((current) => current.map((item) =>
        item._id === appointmentId ? { ...item, status: appointment.status } : item,
      ));
      setSelectedStatus(appointment.status);
      setNotice(`Visit status updated to ${statusLabels[appointment.status].toLowerCase()}.`);
    } catch (failure) {
      if (failure.status === 401) logout();
      else setError(failure.message);
    } finally {
      setUpdatingId(null);
    }
  }

  const visibleAppointments = selectedStatus === 'all' ? appointments :
    appointments.filter(({ status }) => status === selectedStatus);

  return (
    <section className="doctor-dashboard" aria-labelledby="doctor-heading">
      <div className="doctor-heading">
        <div>
          <h1 id="doctor-heading">Doctor panel</h1>
          <p>Check patients in and track each visit through completion.</p>
        </div>
        <button type="button" className="button secondary" disabled={loading || updatingId !== null} onClick={refresh}>
          Refresh queue
        </button>
      </div>
      <div className="queue-filters" role="group" aria-label="Filter by visit status">
        {['all', ...visitStages].map((status) => (
          <button
            key={status}
            type="button"
            className="queue-filter"
            aria-pressed={selectedStatus === status}
            onClick={() => setSelectedStatus(status)}
          >
            <span>{status === 'all' ? 'All visits' : statusLabels[status]}</span>
            <strong>{status === 'all' ? appointments.length : appointments.filter((item) => item.status === status).length}</strong>
          </button>
        ))}
      </div>
      {loading && <p role="status">Loading appointments…</p>}
      {error && <p className="message error" role="alert">{error}</p>}
      {notice && <p className="message success" role="status">{notice}</p>}
      {!loading && !error && visibleAppointments.length === 0 && (
        <p className="panel empty">{appointments.length ? 'No visits match this status.' : 'No appointments in the queue.'}</p>
      )}
      {visibleAppointments.length > 0 && (
        <div className="queue-wrap">
          <table className="queue" aria-label="Appointment queue">
            <thead><tr><th>Patient</th><th>Doctor</th><th>Date and time</th><th>Status</th><th>Next action</th></tr></thead>
            <tbody>
              {visibleAppointments.map((appointment) => {
                const action = visitActions[appointment.status];
                const patientName = appointment.patientId?.name || 'Patient unavailable';
                return (
                  <tr key={appointment._id}>
                    <th scope="row">{patientName}<small>{appointment.appointmentNo}</small></th>
                    <td>{appointment.doctorId?.name || 'Doctor unavailable'}</td>
                    <td>{displayDate(appointment.date)} · {appointment.timeSlot}<small>{appointment.visitType === 'video' ? 'Video' : 'In person'}</small></td>
                    <td><span className={`pill ${statusColors[appointment.status]}`}>{statusLabels[appointment.status]}</span></td>
                    <td>{action ? (
                      <button
                        type="button"
                        className="button primary compact"
                        disabled={loading || updatingId !== null}
                        onClick={() => advance(appointment._id, action.status)}
                      >
                        {updatingId === appointment._id ? 'Updating…' : action.label}
                      </button>
                    ) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
