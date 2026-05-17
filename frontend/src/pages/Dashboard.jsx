import { useState, useEffect } from 'react';
import api from '../utils/api';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [completion, setCompletion] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/reports/summary'),
      api.get('/admin/completion-dashboard'),
    ]).then(([s, c]) => {
      setSummary(s.data);
      setCompletion(c.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  const stats = [
    { label: 'Total Employees', value: summary?.total_employees || 0, icon: '👥', color: 'var(--accent)' },
    { label: 'Total Goals', value: summary?.total_goals || 0, icon: '🎯', color: 'var(--text-2)' },
    { label: 'Approved Goals', value: summary?.approved_goals || 0, icon: '✅', color: 'var(--green)' },
    { label: 'Pending Approval', value: summary?.pending_approval || 0, icon: '⏳', color: 'var(--amber)' },
  ];

  const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];

  return (
    <div style={{ padding: 32 }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, marginBottom: 4 }}>Dashboard</h2>
        <p style={{ color: 'var(--text-2)', fontSize: 13 }}>FY {summary?.cycle_year} — Organization Overview</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        {stats.map(s => (
          <div key={s.label} className="card" style={{ padding: '18px 20px' }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{s.icon}</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Syne', color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Completion Dashboard */}
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, marginBottom: 4 }}>Completion Dashboard</h3>
        <p style={{ color: 'var(--text-2)', fontSize: 12 }}>Real-time view of goal submission and quarterly check-in status</p>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Dept</th>
              <th>Manager</th>
              <th>Goals</th>
              <th>Submitted</th>
              <th>Approved</th>
              {quarters.map(q => <th key={q}>{q} Check-in</th>)}
            </tr>
          </thead>
          <tbody>
            {completion.map(emp => (
              <tr key={emp.employee_id}>
                <td style={{ fontWeight: 500, color: 'var(--text)' }}>{emp.employee_name}</td>
                <td style={{ fontSize: 12 }}>{emp.department || '—'}</td>
                <td style={{ fontSize: 12 }}>{emp.manager_name || '—'}</td>
                <td><span style={{ color: 'var(--accent)', fontWeight: 600 }}>{emp.goal_count}</span></td>
                <td>{emp.goals_submitted
                  ? <span className="badge badge-green">✓</span>
                  : <span className="badge badge-gray">—</span>}</td>
                <td>
                  <span className={emp.approved_count > 0 ? 'badge badge-green' : 'badge badge-gray'}>
                    {emp.approved_count}/{emp.goal_count}
                  </span>
                </td>
                {quarters.map(q => (
                  <td key={q}>
                    {emp.quarter_completion[q]
                      ? <span className="badge badge-green">✓</span>
                      : <span className="badge badge-gray">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {completion.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-3)' }}>No employees found.</div>
        )}
      </div>
    </div>
  );
}
