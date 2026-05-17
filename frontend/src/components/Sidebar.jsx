import { useAuth } from '../context/AuthContext';

const navItems = {
  employee: [
    { id: 'my-goals', label: 'My Goals', icon: '🎯' },
    { id: 'achievements', label: 'Achievements', icon: '📈' },
  ],
  manager: [
    { id: 'team-goals', label: 'Team Goals', icon: '👥' },
    { id: 'team-checkins', label: 'Check-ins', icon: '✅' },
    { id: 'my-goals', label: 'My Goals', icon: '🎯' },
  ],
  admin: [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'team-goals', label: 'All Goals', icon: '📋' },
    { id: 'team-checkins', label: 'Check-ins', icon: '✅' },
    { id: 'users', label: 'Users', icon: '👤' },
    { id: 'cycles', label: 'Cycles', icon: '📅' },
    { id: 'audit', label: 'Audit Log', icon: '🔍' },
    { id: 'reports', label: 'Reports', icon: '📄' },
  ],
};

export default function Sidebar({ page, setPage }) {
  const { user, logout } = useAuth();
  const items = navItems[user?.role] || [];

  return (
    <div style={{
      width: 220, minHeight: '100vh', background: 'var(--surface)',
      borderRight: '1px solid var(--border)', display: 'flex',
      flexDirection: 'column', padding: '20px 12px', flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px', marginBottom: 28 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'linear-gradient(135deg, var(--accent), #8b5cf6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16
        }}>⚛</div>
        <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 16 }}>AtomQuest</span>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1 }}>
        {items.map(item => (
          <button key={item.id} onClick={() => setPage(item.id)} style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 12px', borderRadius: 8, border: 'none',
            cursor: 'pointer', marginBottom: 2, fontSize: 13, fontWeight: 500,
            transition: 'all 0.15s',
            background: page === item.id ? 'var(--accent-dim)' : 'transparent',
            color: page === item.id ? 'var(--accent)' : 'var(--text-2)',
          }}>
            <span>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* User */}
      <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
        <div style={{ padding: '0 8px', marginBottom: 10 }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{user?.name}</p>
          <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 1 }}>{user?.role} · {user?.department || 'N/A'}</p>
        </div>
        <button className="btn btn-ghost btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={logout}>
          Sign Out
        </button>
      </div>
    </div>
  );
}
