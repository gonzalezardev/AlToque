import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import BottomNav from './components/BottomNav.jsx';
import Login from './pages/Login.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Feed from './pages/Feed.jsx';
import Publish from './pages/Publish.jsx';
import MyTurns from './pages/MyTurns.jsx';
import Profile from './pages/Profile.jsx';
import Rate from './pages/Rate.jsx';

function Splash() {
  return (
    <div className="center">
      <div className="spinner" />
    </div>
  );
}

function RequireUser({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RequireProfile() {
  const { user, profile, loading } = useAuth();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <Navigate to="/onboarding" replace />;
  return (
    <div className="app">
      <main className="content">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/onboarding" element={<RequireUser><Onboarding /></RequireUser>} />
      <Route element={<RequireProfile />}>
        <Route index element={<Feed />} />
        <Route path="publicar" element={<Publish />} />
        <Route path="mis-turnos" element={<MyTurns />} />
        <Route path="perfil/:uid" element={<Profile />} />
        <Route path="calificar/:slotId" element={<Rate />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
