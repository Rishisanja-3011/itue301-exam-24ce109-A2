import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function NavBar() {
  const { user, role, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  function signOut() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="site-header">
      <nav className="navigation" aria-label="Main navigation">
        <Link to="/" className="brand"><span className="brand-mark" aria-hidden="true">+</span>MediSlot<span className="brand-clinic">Clinic</span></Link>
        {user && (
          <div className="nav-actions">
            {role === 'patient' && <>
              <Link to="/book" aria-current={pathname === '/book' ? 'page' : undefined}>Book a visit</Link>
              <Link to="/my-appointments" aria-current={pathname === '/my-appointments' ? 'page' : undefined}>My appointments</Link>
            </>}
            {role === 'doctor' && <Link to="/doctor" aria-current={pathname === '/doctor' ? 'page' : undefined}>Doctor panel</Link>}
            {role === 'admin' && <Link to="/admin" aria-current={pathname === '/admin' ? 'page' : undefined}>Manage doctors</Link>}
            <button type="button" className="button secondary compact" onClick={signOut}>Sign out</button>
          </div>
        )}
      </nav>
    </header>
  );
}
