import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute.jsx';
import PublicOnlyRoute from './PublicOnlyRoute.jsx';
import AppLayout from '../layouts/AppLayout.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import ComingSoon from '../pages/ComingSoon.jsx';

// Route-level code splitting: each page is downloaded only when first visited.
const Landing = lazy(() => import('../pages/Landing.jsx'));
const Login = lazy(() => import('../pages/Login.jsx'));
const Register = lazy(() => import('../pages/Register.jsx'));
const Dashboard = lazy(() => import('../pages/Dashboard.jsx'));
const Pantry = lazy(() => import('../pages/Pantry.jsx'));
const PantryNew = lazy(() => import('../pages/PantryNew.jsx'));
const PantryDetail = lazy(() => import('../pages/PantryDetail.jsx'));
const PantryEdit = lazy(() => import('../pages/PantryEdit.jsx'));
const Households = lazy(() => import('../pages/Households.jsx'));
const Settings = lazy(() => import('../pages/Settings.jsx'));
const AcceptInvite = lazy(() => import('../pages/AcceptInvite.jsx'));
const NotFound = lazy(() => import('../pages/NotFound.jsx'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner fullPage />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
        <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />

        <Route path="/app" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="pantry" element={<Pantry />} />
          <Route path="pantry/new" element={<PantryNew />} />
          <Route path="pantry/:itemId" element={<PantryDetail />} />
          <Route path="pantry/:itemId/edit" element={<PantryEdit />} />

          <Route path="recipes" element={<ComingSoon title="Recipes" phase="Phase 4" text="Recipe matching and the Food Rescue Engine will suggest meals that use what is about to expire." />} />
          <Route path="recipes/:recipeId" element={<ComingSoon title="Recipe details" phase="Phase 4" text="Recipe details arrive together with recipe matching." />} />
          <Route path="shopping-list" element={<ComingSoon title="Shopping list" phase="Phase 5" text="A shopping list with restock suggestions based on your low-stock levels." />} />
          <Route path="waste" element={<ComingSoon title="Waste tracking" phase="Phase 4" text="Record what you throw away and why, so you can see where food is being wasted." />} />
          <Route path="analytics" element={<ComingSoon title="Analytics" phase="Phase 5" text="Charts for waste, consumption and expiry, calculated from your own records." />} />
          <Route path="households" element={<Households />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route path="/invite/:token" element={<ProtectedRoute><AcceptInvite /></ProtectedRoute>} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
