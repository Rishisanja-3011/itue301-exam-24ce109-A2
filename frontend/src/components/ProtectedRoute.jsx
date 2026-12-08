import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function ProtectedRoute({ role }) {
  const auth = useAuth();
  if (!auth.token) return <Navigate to="/" replace />;
  if (role && role !== auth.role) return <Navigate to={role === 'admin' ? '/' : '/my-appointments'} replace />;
  return <Outlet />;
}
