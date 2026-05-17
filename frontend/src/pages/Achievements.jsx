import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../utils/useToast.jsx';

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'on_track', label: 'On Track' },
  { value: 'completed', label: 'Completed' },
];

const SCORE_COLOR = (score) => {
  if (!score && score !== 0) return 'var(--text-3)';
  if (score >= 100) return 'var(--green)';
  if (score >= 70) return 'var(--amber)';
  return 'var(--red)';
};

export default function Achievements() {
  const [data, setData] = useState([]);
  const [selectedQ, setSelectedQ] = useState('Q1');
  const [editingCell, setEditingCell] = useState(null); // { goalId, quarter }
  const [cellValues, setCellValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast, ToastContainer } = useToast();

  const fetch = async () => {
    try {
      const res = await api.get('/achievements/my');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const getAch = (goal, quarter) => goal.achievements.find(a => a.quarter === quarter);

  const startEdit = (goal, quarter) => {
    const ach = getAch(goal, quarter);
    setCellValues({
      actual: ach?.actual ?? '',
      progress_status: ach?.progress_status ?? 'not_started',
    });
    setEditingCell({ goalId: goal.goal_id, quarter });
  };

  const saveAch = async (goal) => {
    setSaving(true);
    try {
      await api.post('/achievements/', {
        goal_id: goal.goal_id,
        quarter: selectedQ,
        cycle_year: 2024,
        actual: parseFloat(cellValues.actual) || null,
        progress_status: cellValues.progress_status,
      });
      toast('Achievement saved!', 'success');
      setEditingCell(null);
      fetch();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error saving', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  const approvedGoals = data; // only approved goals come from API

  return (
    <div style={{ padding: 32, maxWidth: 1100 }}>
      <ToastContainer />
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, marginBottom: 4 }}>Achievement Tracker</h2>
        <p style={{ color: 'var(--text-2)', fontSize: 13 }}>Log your actual achievement per quarter</p>
      </div>

      {/* Quarter Tabs */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 24 }}>
        {QUARTERS.map(q => (
          <button key={q} onClick={() => setSelectedQ(q)} className="btn" style={{
            background: selectedQ === q ? 'var(--accent)' : 'var(--surface)',
            color: selectedQ === q ? 'white' : 'var(--text-2)',
            border: `1px solid ${selectedQ === q ? 'var(--accent)' : 'var(--border)'}`,
          }}>{q}</button>
        ))}
      </div>

      {approvedGoals.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-3)' }}>
          <p>No approved goals yet. Goals must be approved by your manager before logging achievements.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Goal</th>
                <th>UoM</th>
                <th>Target</th>
                <th>Weight</th>
                <th>{selectedQ} — Actual</th>
                <th>Status</th>
                <th>Score</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {approvedGoals.map(goal => {
                const ach = getAch(goal, selectedQ);
                const isEditing = editingCell?.goalId === goal.goal_id && editingCell?.quarter === selectedQ;

                return (
                  <tr key={goal.goal_id}>
                    <td style={{ color: 'var(--text)', fontWeight: 500 }}>{goal.goal_title}</td>
                    <td><span style={{ textTransform: 'uppercase', fontSize: 11 }}>{goal.uom}</span></td>
                    <td>{goal.target?.toLocaleString()}</td>
                    <td><span style={{ color: 'var(--accent)', fontWeight: 600 }}>{goal.weightage}%</span></td>
                    <td>
                      {isEditing ? (
                        <input className="input" type="number" value={cellValues.actual}
                          onChange={e => setCellValues({ ...cellValues, actual: e.target.value })}
                          style={{ width: 120 }} autoFocus />
                      ) : (
                        <span style={{ color: ach?.actual != null ? 'var(--text)' : 'var(--text-3)' }}>
                          {ach?.actual != null ? ach.actual.toLocaleString() : '—'}
                        </span>
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <select className="input" value={cellValues.progress_status}
                          onChange={e => setCellValues({ ...cellValues, progress_status: e.target.value })}
                          style={{ width: 140 }}>
                          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      ) : (
                        <span className={
                          ach?.progress_status === 'completed' ? 'badge badge-green' :
                          ach?.progress_status === 'on_track' ? 'badge badge-blue' :
                          ach?.progress_status === 'not_started' ? 'badge badge-gray' : 'badge badge-gray'
                        }>{ach?.progress_status?.replace('_', ' ') || 'Not started'}</span>
                      )}
                    </td>
                    <td>
                      {ach?.score != null ? (
                        <span style={{ fontWeight: 700, color: SCORE_COLOR(ach.score) }}>
                          {ach.score.toFixed(1)}%
                        </span>
                      ) : <span style={{ color: 'var(--text-3)' }}>—</span>}
                    </td>
                    <td>
                      {isEditing ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-success btn-sm" onClick={() => saveAch(goal)} disabled={saving}>Save</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditingCell(null)}>✕</button>
                        </div>
                      ) : (
                        <button className="btn btn-ghost btn-sm" onClick={() => startEdit(goal, selectedQ)}>
                          {ach?.actual != null ? 'Edit' : 'Log'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
