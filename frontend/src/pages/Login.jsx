import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function Login({ onLogin }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await login(email, password);
      onLogin(user);
    } catch {
      setError('Invalid credentials. Try seeding demo users first.');
    } finally {
      setLoading(false);
    }
  };

  const seedDemo = async () => {
    setSeeding(true);
    try {
      await api.post('/auth/seed-demo');
      setError('');
      alert('Demo users created!\n\nAdmin: admin@atomquest.com / admin123\nManager: manager@atomquest.com / manager123\nEmployee: employee@atomquest.com / employee123');
    } catch (err) {
      const msg = err.response?.data?.detail || 'Seeding failed';
      alert(msg);
    } finally {
      setSeeding(false);
    }
  };

  const quickLogin = (role) => {
    const creds = {
      employee: ['employee@atomquest.com', 'employee123'],
      manager: ['manager@atomquest.com', 'manager123'],
      admin: ['admin@atomquest.com', 'admin123'],
    };
    setEmail(creds[role][0]);
    setPassword(creds[role][1]);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ width: 400 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 14,
            background: 'linear-gradient(135deg, var(--accent), #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px', fontSize: 24
          }}>⚛</div>
          <h1 style={{ fontSize: 28, color: 'var(--text)', marginBottom: 4 }}>AtomQuest</h1>
          <p style={{ color: 'var(--text-2)', fontSize: 13 }}>Goal Setting & Tracking Portal</p>
        </div>

        <div className="card">
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="label">Email</label>
              <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" required />
            </div>
            <div className="form-group">
              <label className="label">Password</label>
              <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            {error && <p style={{ color: 'var(--red)', fontSize: 12, marginBottom: 12 }}>{error}</p>}
            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
            <p style={{ color: 'var(--text-3)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Quick login (demo)</p>
            <div style={{ display: 'flex', gap: 8 }}>
              {['employee', 'manager', 'admin'].map(r => (
                <button key={r} className="btn btn-ghost btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={() => quickLogin(r)}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
            <button className="btn btn-ghost" style={{ width: '100%', marginTop: 10, justifyContent: 'center', color: 'var(--amber)' }}
              onClick={seedDemo} disabled={seeding}>
              {seeding ? 'Seeding…' : '🌱 Seed Demo Users'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
