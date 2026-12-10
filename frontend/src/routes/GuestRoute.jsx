import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function GuestRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (isAuthenticated && user) {
    const target =
      user.role === 'recruiter'
        ? '/recruiter/dashboard'
        : '/candidate/dashboard';
    return <Navigate to={target} replace />;
  }

  return children;
}
