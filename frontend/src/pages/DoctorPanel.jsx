import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { displayDate, statusColors, statusLabels, visitStages } from '../components/AppointmentCard';

const visitActions = {
  booked: { label: 'Check in', status: 'checked-in' },
  'checked-in': { label: 'Start consultation', status: 'in-consultation' },
  'in-consultation': { label: 'Complete visit', status: 'completed' },
};
const queueViews = {
  today: { label: 'Today', filters: ['all', ...visitStages.slice(0, -1)], empty: 'No active appointments today.' },
  upcoming: { label: 'Upcoming', filters: [], empty: 'No upcoming appointments.' },
  history: { label: 'History', filters: ['all', 'completed'], empty: 'No appointment history yet.' },
};
const refreshInterval = 5000;

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [updatingId, setUpdatingId] = useState(null);
  const [view, setView] = useState('today');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [notice, setNotice] = useState('');
  const refreshVersion = useRef(0);

  useEffect(() => {
    if (updatingId !== null) return;
    const controller = new AbortController();
    const version = refreshVersion.current;
    const isCurrent = () => !controller.signal.aborted && version === refreshVersion.current;
    let timer;

    async function loadQueue() {
      if (!isCurrent()) return;
      try {
        const { appointments } = await api(`/appointments/queue?view=${view}`, { token, signal: controller.signal });
        if (!isCurrent()) return;
        setAppointments(appointments);
        setLoadError('');
      } catch (failure) {
        if (!isCurrent()) return;
        if (failure.status === 401) {
          controller.abort();
          logout();
          return;
        }
        setLoadError('Unable to load appointments. Retrying shortly.');
      } finally {
        if (isCurrent()) {
          setLoading(false);
          timer = setTimeout(loadQueue, refreshInterval);
        }
      }
    }

    loadQueue();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [token, logout, view, refreshCount, updatingId]);

  function refresh() {
    refreshVersion.current += 1;
    setError('');
    setLoadError('');
    setLoading(true);
    setRefreshCount((count) => count + 1);
  }

  function selectView(nextView, status = 'all') {
    setSelectedStatus(status);
    setError('');
    setNotice('');
    if (nextView === view) return;

    refreshVersion.current += 1;
    setAppointments([]);
    setLoadError('');
    setLoading(true);
    setView(nextView);
  }

  async function advance(appointmentId, status) {
    // Discard any queue response from before this status change started.
    refreshVersion.current += 1;
    setError('');
    setNotice('');
    setUpdatingId(appointmentId);
    try {
      const { appointment } = await api(`/appointments/${appointmentId}/status`, {
        method: 'PATCH', token, body: { status },
      });
      if (appointment.status === 'completed') {
        selectView('history', 'completed');
      } else {
        setAppointments((current) => current.map((item) =>
          item._id === appointmentId ? { ...item, status: appointment.status } : item,
        ));
        setSelectedStatus(appointment.status);
      }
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
  const currentView = queueViews[view];
  const canUpdateVisits = view === 'today';

  return (
    <section className="doctor-dashboard" aria-labelledby="doctor-heading">
      <div className="doctor-heading">
        <div>
          <h1 id="doctor-heading">Doctor panel</h1>
          <p>Manage today’s visits and review upcoming appointments and history.</p>
        </div>
        <button type="button" className="button secondary" disabled={loading || updatingId !== null} onClick={refresh}>
          Refresh queue
        </button>
      </div>
      <div className="queue-views" role="group" aria-label="Appointment period">
        {Object.entries(queueViews).map(([key, { label }]) => (
          <button key={key} type="button" className="queue-view"
            aria-pressed={view === key} disabled={updatingId !== null} onClick={() => selectView(key)}>
            {label}
          </button>
        ))}
      </div>
      {currentView.filters.length > 0 && (
        <div className="queue-filters" role="group" aria-label="Filter by visit status">
          {currentView.filters.map((status) => (
            <button
              key={status}
              type="button"
              className="queue-filter"
              aria-pressed={selectedStatus === status}
              disabled={updatingId !== null}
              onClick={() => setSelectedStatus(status)}
            >
              <span>{status === 'all' ? 'All visits' : statusLabels[status]}</span>
              <strong>{status === 'all' ? appointments.length : appointments.filter((item) => item.status === status).length}</strong>
            </button>
          ))}
        </div>
      )}
      {loading && <p role="status">Loading appointments…</p>}
      {(error || loadError) && <p className="message error" role="alert">{error || loadError}</p>}
      {notice && <p className="message success" role="status">{notice}</p>}
      {!loading && !loadError && visibleAppointments.length === 0 && (
        <p className="panel empty">{appointments.length ? 'No visits match this status.' : currentView.empty}</p>
      )}
      {visibleAppointments.length > 0 && (
        <div className="queue-wrap">
          <table className="queue" aria-label={`${currentView.label} appointments`}>
            <thead><tr><th>Patient</th><th>Doctor</th><th>Date and time</th><th>Status</th>{canUpdateVisits && <th>Next action</th>}</tr></thead>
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
                    {canUpdateVisits && <td className="queue-action">{action ? (
                      <button
                        type="button"
                        className="button primary compact"
                        disabled={loading || updatingId !== null}
                        onClick={() => advance(appointment._id, action.status)}
                      >
                        {updatingId === appointment._id ? 'Updating…' : action.label}
                      </button>
                    ) : '—'}</td>}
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
