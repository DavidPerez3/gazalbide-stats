import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { loginPath } from "../lib/authDestination.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function PrivateRoute({ children, adminOnly = false }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p role="status">Comprobando acceso…</p>;

  if (!user) {
    return <Navigate to={loginPath(location.pathname + location.search)} replace />;
  }

  const isAdmin =
    profile?.is_admin === true;

  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}
