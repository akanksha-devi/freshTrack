import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import useAuth from '../hooks/useAuth.js';
import useHousehold from '../hooks/useHousehold.js';

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const { activeId } = useHousehold();
  const location = useLocation();
  const navigate = useNavigate();

  // Close the mobile menu after navigating.
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="app-main">
        <Header user={user} onMenu={() => setMenuOpen(true)} onLogout={handleLogout} />
        <main className="app-content">
          <Suspense fallback={<LoadingSpinner />}>
            {/* Changing the key remounts the page, so switching pantries always refetches fresh data. */}
            <Outlet key={activeId || 'personal'} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
