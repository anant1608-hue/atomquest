// AuditLog.jsx
import { useState, useEffect } from 'react';
import api from '../utils/api';

export function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/audit-logs').then(r => setLogs(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  return (
    <div style={{ padding: 32 }}>
      <h2 style={{ fontSize: 22, marginBottom: 4 }}>Audit Log</h2>
      <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 24 }}>All post-lock changes to goals</p>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Changed By</th>
              <th>Goal</th>
              <th>Field</th>
              <th>Old Value</th>
              <th>New Value</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l.id}>
                <td style={{ fontSize: 11, color: 'var(--text-3)' }}>{new Date(l.changed_at).toLocaleString()}</td>
                <td style={{ fontWeight: 500, color: 'var(--text)' }}>{l.changed_by}</td>
                <td style={{ color: 'var(--text)' }}>{l.goal_title || `#${l.goal_id}`}</td>
                <td><span className="badge badge-blue">{l.field_changed}</span></td>
                <td style={{ color: 'var(--red)', fontSize: 12 }}>{l.old_value}</td>
                <td style={{ color: 'var(--green)', fontSize: 12 }}>{l.new_value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)' }}>No audit entries yet.</div>
        )}
      </div>
    </div>
  );
}

// Users.jsx
export function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'employee', department: '', manager_id: '' });
  const [saving, setSaving] = useState(false);

  const fetchUsers = () => {
    api.get('/admin/users').then(r => setUsers(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchUsers(); }, []);

  const createUser = async () => {
    setSaving(true);
    try {
      await api.post('/admin/users', { ...form, manager_id: form.manager_id ? parseInt(form.manager_id) : null });
      setShowForm(false);
      setForm({ name: '', email: '', password: '', role: 'employee', department: '', manager_id: '' });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const managers = users.filter(u => u.role === 'manager' || u.role === 'admin');

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>User Management</h2>
          <p style={{ color: 'var(--text-2)', fontSize: 13 }}>Manage org hierarchy and role assignments</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Add User</button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontFamily: 'Syne', fontSize: 16, marginBottom: 16 }}>New User</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="label">Full Name</label>
              <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Password</label>
              <input className="input" type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Role</label>
              <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label className="label">Department</label>
              <input className="input" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Manager</label>
              <select className="input" value={form.manager_id} onChange={e => setForm({ ...form, manager_id: e.target.value })}>
                <option value="">None</option>
                {managers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createUser} disabled={saving}>Create User</button>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Manager</th></tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td style={{ fontWeight: 500, color: 'var(--text)' }}>{u.name}</td>
                <td style={{ fontSize: 12 }}>{u.email}</td>
                <td>
                  <span className={u.role === 'admin' ? 'badge badge-red' : u.role === 'manager' ? 'badge badge-amber' : 'badge badge-blue'}>
                    {u.role}
                  </span>
                </td>
                <td style={{ fontSize: 12 }}>{u.department || '—'}</td>
                <td style={{ fontSize: 12 }}>{u.manager_name || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Cycles.jsx
export function Cycles() {
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ cycle_year: 2024, phase: 'goal_setting', window_open: '', window_close: '' });
  const [saving, setSaving] = useState(false);

  const PHASES = ['goal_setting', 'Q1', 'Q2', 'Q3', 'Q4'];

  const fetchCycles = () => {
    api.get('/admin/cycles').then(r => setCycles(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchCycles(); }, []);

  const createCycle = async () => {
    setSaving(true);
    try {
      await api.post('/admin/cycles', form);
      setShowForm(false);
      fetchCycles();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const toggleCycle = async (id) => {
    await api.put(`/admin/cycles/${id}/toggle`);
    fetchCycles();
  };

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>Cycle Management</h2>
          <p style={{ color: 'var(--text-2)', fontSize: 13 }}>Configure check-in windows and goal-setting periods</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Cycle</button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontFamily: 'Syne', fontSize: 16, marginBottom: 16 }}>New Cycle Window</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="label">Year</label>
              <input className="input" type="number" value={form.cycle_year} onChange={e => setForm({ ...form, cycle_year: parseInt(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="label">Phase</label>
              <select className="input" value={form.phase} onChange={e => setForm({ ...form, phase: e.target.value })}>
                {PHASES.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Window Opens</label>
              <input className="input" type="datetime-local" value={form.window_open} onChange={e => setForm({ ...form, window_open: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="label">Window Closes</label>
              <input className="input" type="datetime-local" value={form.window_close} onChange={e => setForm({ ...form, window_close: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={createCycle} disabled={saving}>Create</button>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead>
            <tr><th>Year</th><th>Phase</th><th>Window Opens</th><th>Window Closes</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {cycles.map(c => (
              <tr key={c.id}>
                <td style={{ fontWeight: 600, color: 'var(--text)' }}>{c.cycle_year}</td>
                <td><span className="badge badge-blue">{c.phase}</span></td>
                <td style={{ fontSize: 12 }}>{new Date(c.window_open).toLocaleDateString()}</td>
                <td style={{ fontSize: 12 }}>{new Date(c.window_close).toLocaleDateString()}</td>
                <td>{c.is_active ? <span className="badge badge-green">Active</span> : <span className="badge badge-gray">Inactive</span>}</td>
                <td>
                  <button className="btn btn-ghost btn-sm" onClick={() => toggleCycle(c.id)}>
                    {c.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {cycles.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)' }}>No cycles configured.</div>
        )}
      </div>
    </div>
  );
}

// Reports.jsx
export function Reports() {
  const downloadReport = () => {
    const token = localStorage.getItem('token');
    const url = `${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/reports/achievement-report?cycle_year=2024`;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'achievement_report_2024.csv';
    // Attach auth header via fetch
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = 'achievement_report_2024.csv';
        link.click();
        URL.revokeObjectURL(blobUrl);
      });
  };

  return (
    <div style={{ padding: 32 }}>
      <h2 style={{ fontSize: 22, marginBottom: 4 }}>Reports</h2>
      <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 24 }}>Export data for appraisal and analysis</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="card">
          <div style={{ fontSize: 28, marginBottom: 12 }}>📊</div>
          <h3 style={{ fontFamily: 'Syne', fontSize: 16, marginBottom: 6 }}>Achievement Report</h3>
          <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16 }}>
            Full CSV export of all employees' planned targets vs. actual achievement across all quarters for FY 2024.
          </p>
          <button className="btn btn-primary" onClick={downloadReport}>⬇ Download CSV</button>
        </div>

        <div className="card">
          <div style={{ fontSize: 28, marginBottom: 12 }}>📋</div>
          <h3 style={{ fontFamily: 'Syne', fontSize: 16, marginBottom: 6 }}>Completion Dashboard</h3>
          <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16 }}>
            Real-time completion view available in the Dashboard page, showing which employees and managers have completed quarterly check-ins.
          </p>
          <a href="#" className="btn btn-ghost" onClick={e => { e.preventDefault(); window.location.hash = 'dashboard'; }}>
            → View Dashboard
          </a>
        </div>
      </div>
    </div>
  );
}
