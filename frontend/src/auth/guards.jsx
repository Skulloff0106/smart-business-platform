import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { canAccess, homeFor } from '../lib/permissions.js';
import { EmptyState } from '../components/ui/States.jsx';

export function RequireAuth({ children, allowNoBusiness = false }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  // Temporary-password logins must set a new password before using the app.
  if (user.mustChangePassword && location.pathname !== '/account/password') {
    return <Navigate to="/account/password" replace />;
  }

  if (!allowNoBusiness && !user.businessId) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}

export function GuestOnly({ children }) {
  const { user } = useAuth();

  if (user) {
    return (
      <Navigate
        to={user.businessId ? homeFor(user.role) : '/onboarding'}
        replace
      />
    );
  }

  return children;
}

export function RequireFeature({ feature, children }) {
  const { user, refreshBusinessAccess } = useAuth();
  const businessId = user?.businessId;
  const role = user?.role;
  const [verification, setVerification] = useState({
    key: null,
    status: 'idle',
    error: null,
  });
  const [retryCount, setRetryCount] = useState(0);

  const verificationKey = `${businessId ?? ''}:${role ?? ''}`;

  useEffect(() => {
    let active = true;

    async function verifyRole() {
      if (!businessId || role) {
        setVerification({
          key: verificationKey,
          status: 'done',
          error: null,
        });
        return;
      }

      setVerification({
        key: verificationKey,
        status: 'checking',
        error: null,
      });

      try {
        const refreshedUser = await refreshBusinessAccess();

        if (!refreshedUser?.role) {
          throw new Error('The server did not return a role for this business membership.');
        }

        if (active) {
          setVerification({
            key: verificationKey,
            status: 'done',
            error: null,
          });
        }
      } catch (error) {
        if (active) {
          setVerification({
            key: verificationKey,
            status: 'error',
            error: error.message || 'Business access verification failed.',
          });
        }
      }
    }

    verifyRole();

    return () => {
      active = false;
    };
    // refreshBusinessAccess is a context action; user/business changes control re-verification.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businessId, role, retryCount]);

  if (businessId && !role) {
    if (
      verification.key === verificationKey &&
      verification.status === 'error'
    ) {
      return (
        <EmptyState
          title="Unable to verify business access"
          body={verification.error}
          action={
            <button
              className="btn"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Try again
            </button>
          }
        />
      );
    }

    return <div className="page-loading" role="status">Verifying your business access...</div>;
  }

  if (!canAccess(role, feature)) {
    return (
      <EmptyState
        title="No access to this area"
        body="Your role does not include this page. Ask the business owner if you need access."
      />
    );
  }

  return children;
}
