import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-center p-6">
        <h2 className="text-3xl font-bold text-red-500 mb-4 font-sans">Access Denied</h2>
        <p className="text-slate-400 max-w-md">
          You do not have the required permissions to view this page. If you believe this is an error, please log in with a different account.
        </p>
        <Navigate to="/" replace />
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
