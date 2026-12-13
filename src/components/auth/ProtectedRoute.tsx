import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

// ─── Loading Spinner ─────────────────────────────────────────────────────────

function AuthLoadingScreen() {
  return (
    <div className="auth-loading-screen">
      <div className="auth-loading-spinner" />
      <p className="auth-loading-text font-inter">Loading your studio…</p>
    </div>
  );
}

// ─── Protected Route Wrapper ─────────────────────────────────────────────────

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Still checking session — show spinner
  if (loading) {
    return <AuthLoadingScreen />;
  }

  // Not authenticated — redirect to login
  if (!user) {
    return <Navigate to="/login" replace state={{ returnTo: `${location.pathname}${location.search}` }} />;
  }

  // Authenticated — render children
  return <>{children}</>;
}
