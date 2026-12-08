import React from 'react';

export const statusColors = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'gray',
};

export const statusLabels = {
  booked: 'Booked',
  'checked-in': 'Checked in',
  'in-consultation': 'In consultation',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const visitStages = ['booked', 'checked-in', 'in-consultation', 'completed'];

export function displayDate(date) {
  return date.slice(0, 10).split('-').reverse().join('/');
}

export default function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  const currentStage = visitStages.indexOf(status);

  return (
    <article className="appointment">
      <header className="appointment-top">
        <div>
          <h2>{doctorName}</h2>
          <p className="appointment-id">Reference {appointmentNo}</p>
        </div>
        <span className={`pill ${statusColors[status]}`}>{statusLabels[status]}</span>
      </header>
      <dl className="appointment-details">
        <div><dt>Date</dt><dd><time dateTime={date.slice(0, 10)}>{displayDate(date)}</time></dd></div>
        <div><dt>Time</dt><dd>{timeSlot}</dd></div>
        <div><dt>Visit type</dt><dd>{visitType === 'video' ? <span className="pill video">VIDEO</span> : 'In person'}</dd></div>
        <div><dt>Fee</dt><dd>₹{fee}</dd></div>
      </dl>
      {currentStage >= 0 && (
        <footer className="appointment-footer">
          <ol className="visit-progress" aria-label="Visit progress">
            {visitStages.map((stage, index) => (
              <li
                key={stage}
                className={index <= currentStage ? 'reached' : undefined}
                aria-current={index === currentStage ? 'step' : undefined}
              >
                {statusLabels[stage]}
              </li>
            ))}
          </ol>
          {status === 'booked' && (
            <button className="button secondary compact" type="button" onClick={() => onCancel(appointmentNo)}>
              Cancel
            </button>
          )}
        </footer>
      )}
    </article>
  );
}
