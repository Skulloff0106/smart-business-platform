import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { canAccess } from '../lib/permissions.js';
import { EmptyState } from '../components/ui/States.jsx';

export function RequireAuth({ children, allowNoBusiness = false }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!allowNoBusiness && !user.businessId) return <Navigate to="/onboarding" replace />;
  return children;
}

export function GuestOnly({ children }) {
  const { user } = useAuth();
  if (user) return <Navigate to={user.businessId ? '/dashboard' : '/onboarding'} replace />;
  return children;
}

// UI hiding only. The backend must reject requests the role is not allowed to make.
export function RequireFeature({ feature, children }) {
  const { user } = useAuth();
  if (!canAccess(user.role, feature)) {
    return (
      <EmptyState
        title="No access to this area"
        body="Your role does not include this page. Ask the business owner if you need access."
      />
    );
  }
  return children;
}
