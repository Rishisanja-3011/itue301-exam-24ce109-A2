import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const homeByRole = {
  patient: '/my-appointments',
  doctor: '/doctor',
  admin: '/admin',
};

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  if (user && homeByRole[user.role]) return <Navigate replace to={homeByRole[user.role]} />;

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (registering) {
        await api('/auth/register', { method: 'POST', body: fields });
        setRegistering(false);
        setNotice('Account created. Sign in to book a visit.');
      } else {
        const result = await api('/auth/login', { method: 'POST', body: fields });
        login(result.user, result.token);
        navigate(homeByRole[result.user.role] || '/', { replace: true });
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function toggleMode() {
    setRegistering(!registering);
    setError('');
    setNotice('');
  }

  return (
    <section className="login-layout">
      <div className="login-intro">
        <p className="eyebrow">MediSlot Clinic</p>
        <h1>Your clinic appointments, online.</h1>
        <p>Book an in-person or video consultation and follow the status of your visit.</p>
      </div>
      <div className="panel login-panel">
        <h2>{registering ? 'Create a patient account' : 'Sign in'}</h2>
        <form key={String(registering)} onSubmit={submit}>
          {registering && <label>Full name<input name="name" autoComplete="name" required /></label>}
          <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
          {registering && <label>Phone number<input name="phone" type="tel" autoComplete="tel" pattern="[0-9]{10}" required /></label>}
          <label>Password<input name="password" type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} required /></label>
          {error && <p className="message error" role="alert">{error}</p>}
          {notice && <p className="message success" role="status">{notice}</p>}
          <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}</button>
        </form>
        <button type="button" className="text-button" disabled={busy} onClick={toggleMode}>
          {registering ? 'Back to sign in' : 'Create a patient account'}
        </button>
      </div>
    </section>
  );
}
