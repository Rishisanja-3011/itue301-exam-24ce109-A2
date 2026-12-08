import React, { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';
import './styles.css';

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <NavBar />
      <main className="page">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/book" element={<BookAppointmentPage />} />
            <Route path="/my-appointments" element={<MyAppointmentsPage />} />
          </Route>
          <Route element={<ProtectedRoute role="doctor" />}>
            <Route path="/doctor" element={
              <Suspense fallback={<p role="status">Loading doctor tools…</p>}>
                <DoctorPanel />
              </Suspense>
            } />
          </Route>
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="/admin" element={
              <Suspense fallback={<p role="status">Loading doctor settings…</p>}>
                <AdminPanel />
              </Suspense>
            } />
          </Route>
          <Route path="*" element={<Navigate replace to="/" />} />
        </Routes>
      </main>
    </AuthProvider>
  </BrowserRouter>,
);
