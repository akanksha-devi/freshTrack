import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

// Login and register pages: signed-in users go to where they were headed, or the dashboard.
export default function PublicOnlyRoute({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <LoadingSpinner fullPage label="Checking your session" />;
  if (status === 'authenticated') {
    const from = location.state?.from;
    return <Navigate to={from ? `${from.pathname}${from.search || ''}` : '/app/dashboard'} replace />;
  }
  return children;
}
