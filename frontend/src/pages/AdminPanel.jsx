import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

function DoctorSettings({ doctor, onUpdate }) {
  const { token, logout } = useAuth();
  const [draftFee, setDraftFee] = useState(null);
  const [saving, setSaving] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const fee = draftFee ?? String(doctor.consultationFee);

  async function update(field, value) {
    setSaving(field);
    setNotice('');
    setError('');
    try {
      const result = await api(`/doctors/${doctor._id}/settings`, {
        method: 'PATCH', token, body: { [field]: value },
      });
      onUpdate(result.doctor);
      if (field === 'consultationFee') {
        setDraftFee(null);
        setNotice('Consultation fee updated.');
      } else {
        setNotice(result.doctor.isAvailable ? 'Now accepting bookings.' : 'New bookings paused.');
      }
    } catch (failure) {
      if (failure.status === 401) logout();
      else setError(failure.message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <article className="panel doctor-settings" aria-labelledby={`doctor-${doctor._id}`}>
      <div className="doctor-settings-title">
        <div>
          <h2 id={`doctor-${doctor._id}`}>{doctor.name}</h2>
          <p>{doctor.specialization}</p>
        </div>
        <span className={`pill ${doctor.isAvailable ? 'green' : 'gray'}`}>
          {doctor.isAvailable ? 'Available' : 'Unavailable'}
        </span>
      </div>

      <form className="doctor-fee-form" onSubmit={(event) => {
        event.preventDefault();
        update('consultationFee', Number(fee));
      }}>
        <label>Consultation fee
          <span className="fee-input">
            <span aria-hidden="true">₹</span>
            <input type="number" min="100" max="5000" step="any" required value={fee}
              disabled={saving !== null} onChange={(event) => setDraftFee(event.target.value)} />
          </span>
        </label>
        <button className="button primary" disabled={saving !== null || Number(fee) === doctor.consultationFee}>
          {saving === 'consultationFee' ? 'Saving…' : 'Save fee'}
        </button>
      </form>

      <div className="doctor-availability">
        <span>Accept new bookings</span>
        <button type="button" className="availability-switch" role="switch"
          aria-checked={doctor.isAvailable} aria-label={`Accept new bookings for ${doctor.name}`}
          disabled={saving !== null} onClick={() => update('isAvailable', !doctor.isAvailable)} />
      </div>
      {error && <p role="alert" className="message error">{error}</p>}
      {notice && <p role="status" className="message success">{notice}</p>}
    </article>
  );
}

export default function AdminPanel() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api('/doctors', { signal: controller.signal })
      .then(({ doctors }) => setDoctors(doctors))
      .catch(() => {
        if (!controller.signal.aborted) setError('Unable to load the doctor list.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  function updateDoctor(doctor) {
    setDoctors((current) => current.map((item) => item._id === doctor._id ? doctor : item));
  }

  return (
    <section aria-labelledby="admin-heading">
      <div className="page-heading">
        <h1 id="admin-heading">Manage doctors</h1>
        <p>Set consultation fees and booking availability.</p>
      </div>
      {loading && <p role="status">Loading doctors…</p>}
      {error && <p role="alert" className="message error">{error}</p>}
      {!loading && !error && doctors.length === 0 && <p className="panel">No doctors have been added.</p>}
      <div className="doctor-settings-grid">
        {doctors.map((doctor) => <DoctorSettings key={doctor._id} doctor={doctor} onUpdate={updateDoctor} />)}
      </div>
    </section>
  );
}
