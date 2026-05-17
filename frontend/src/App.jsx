import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import MyGoals from './pages/MyGoals';
import Achievements from './pages/Achievements';
import TeamGoals from './pages/TeamGoals';
import TeamCheckins from './pages/TeamCheckins';
import Dashboard from './pages/Dashboard';
import { AuditLog, Users, Cycles, Reports } from './pages/AdminPages';

function defaultPage(role) {
  if (role === 'admin') return 'dashboard';
  if (role === 'manager') return 'team-goals';
  return 'my-goals';
}

function AppContent() {
  const { user, loading } = useAuth();
  const [page, setPage] = useState(null);

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-2)' }}>
      Loading…
    </div>
  );

  if (!user) return <Login onLogin={(u) => setPage(defaultPage(u.role))} />;

  const currentPage = page || defaultPage(user.role);

  const renderPage = () => {
    switch (currentPage) {
      case 'my-goals':      return <MyGoals />;
      case 'achievements':  return <Achievements />;
      case 'team-goals':    return <TeamGoals />;
      case 'team-checkins': return <TeamCheckins />;
      case 'dashboard':     return <Dashboard />;
      case 'audit':         return <AuditLog />;
      case 'users':         return <Users />;
      case 'cycles':        return <Cycles />;
      case 'reports':       return <Reports />;
      default:              return <MyGoals />;
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar page={currentPage} setPage={setPage} />
      <main style={{ flex: 1, overflowY: 'auto' }}>
        {renderPage()}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
