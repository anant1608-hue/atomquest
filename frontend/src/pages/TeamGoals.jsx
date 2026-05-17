import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../utils/useToast.jsx';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE = {
  draft: <span className="badge badge-gray">Draft</span>,
  submitted: <span className="badge badge-blue">Awaiting Approval</span>,
  approved: <span className="badge badge-green">Approved</span>,
  returned: <span className="badge badge-red">Returned</span>,
};

export default function TeamGoals() {
  const { user } = useAuth();
  const [teamData, setTeamData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState(null); // { employee_id, action }
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sharedModal, setSharedModal] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [sharedForm, setSharedForm] = useState({ thrust_area: '', title: '', description: '', uom: 'min', target: '', employee_ids: [] });
  const [thrustAreas, setThrustAreas] = useState([]);
  const { toast, ToastContainer } = useToast();

  const fetchAll = async () => {
    try {
      const [team, users, areas] = await Promise.all([
        api.get('/goals/team'),
        api.get('/auth/users'),
        api.get('/goals/thrust-areas'),
      ]);
      setTeamData(team.data);
      setAllUsers(users.data.filter(u => u.role === 'employee'));
      setThrustAreas(areas.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleApproveAll = async () => {
    setSubmitting(true);
    try {
      await api.post('/goals/approve-all', null, {
        params: { employee_id: actionModal.employee_id, comment }
      });
      toast('Goals approved!', 'success');
      setActionModal(null); setComment('');
      fetchAll();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturnAll = async () => {
    setSubmitting(true);
    try {
      await api.post('/goals/return-all', null, {
        params: { employee_id: actionModal.employee_id, comment }
      });
      toast('Goals returned for rework', 'success');
      setActionModal(null); setComment('');
      fetchAll();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const pushSharedGoal = async () => {
    if (!sharedForm.employee_ids.length) { toast('Select at least one employee', 'error'); return; }
    setSubmitting(true);
    try {
      await api.post('/goals/shared', { ...sharedForm, cycle_year: 2024 });
      toast('Shared goal pushed!', 'success');
      setSharedModal(false);
      setSharedForm({ thrust_area: '', title: '', description: '', uom: 'min', target: '', employee_ids: [] });
      fetchAll();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const unlockGoal = async (goalId) => {
    try {
      await api.post(`/goals/${goalId}/unlock`);
      toast('Goal unlocked', 'success');
      fetchAll();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error', 'error');
    }
  };

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  return (
    <div style={{ padding: 32 }}>
      <ToastContainer />

      {/* Shared Goal Modal */}
      {sharedModal && (
        <div className="modal-overlay">
          <div className="modal">
            <h3 style={{ fontFamily: 'Syne', fontSize: 18, marginBottom: 20 }}>Push Shared / KPI Goal</h3>
            <div className="form-group">
              <label className="label">Thrust Area</label>
              <select className="input" value={sharedForm.thrust_area} onChange={e => setSharedForm({ ...sharedForm, thrust_area: e.target.value })}>
                <option value="">Select…</option>
                {thrustAreas.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Goal Title (read-only for recipients)</label>
              <input className="input" value={sharedForm.title} onChange={e => setSharedForm({ ...sharedForm, title: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="label">UoM</label>
                <select className="input" value={sharedForm.uom} onChange={e => setSharedForm({ ...sharedForm, uom: e.target.value })}>
                  <option value="min">Min (Higher is Better)</option>
                  <option value="max">Max (Lower is Better)</option>
                  <option value="timeline">Timeline</option>
                  <option value="zero">Zero = Success</option>
                </select>
              </div>
              <div className="form-group">
                <label className="label">Target (read-only for recipients)</label>
                <input className="input" type="number" value={sharedForm.target} onChange={e => setSharedForm({ ...sharedForm, target: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="label">Push to Employees (multi-select)</label>
              <select className="input" multiple size={5} value={sharedForm.employee_ids.map(String)}
                onChange={e => setSharedForm({ ...sharedForm, employee_ids: Array.from(e.target.selectedOptions, o => parseInt(o.value)) })}>
                {allUsers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.department || 'N/A'})</option>)}
              </select>
              <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>Hold Ctrl/Cmd to select multiple</p>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setSharedModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={pushSharedGoal} disabled={submitting}>Push Goal</button>
            </div>
          </div>
        </div>
      )}

      {/* Approval Modal */}
      {actionModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ width: 480 }}>
            <h3 style={{ fontFamily: 'Syne', fontSize: 18, marginBottom: 16 }}>
              {actionModal.action === 'approve' ? '✅ Approve Goals' : '↩ Return for Rework'}
            </h3>
            <div className="form-group">
              <label className="label">Comment {actionModal.action === 'return' ? '(required)' : '(optional)'}</label>
              <textarea className="input" rows={3} value={comment} onChange={e => setComment(e.target.value)}
                placeholder={actionModal.action === 'approve' ? 'Optional feedback…' : 'Reason for returning…'} style={{ resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => { setActionModal(null); setComment(''); }}>Cancel</button>
              {actionModal.action === 'approve'
                ? <button className="btn btn-success" onClick={handleApproveAll} disabled={submitting}>Approve All</button>
                : <button className="btn btn-danger" onClick={handleReturnAll} disabled={submitting || !comment}>Return All</button>
              }
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>{user?.role === 'admin' ? 'All Employee Goals' : 'Team Goals'}</h2>
          <p style={{ color: 'var(--text-2)', fontSize: 13 }}>Review, approve, or return goal sheets</p>
        </div>
        {user?.role !== 'employee' && (
          <button className="btn btn-ghost" onClick={() => setSharedModal(true)}>📤 Push Shared Goal</button>
        )}
      </div>

      {teamData.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-3)' }}>
          No team goals found.
        </div>
      ) : (
        teamData.map(emp => {
          const hasSubmitted = emp.goals.some(g => g.status === 'submitted');
          const totalW = emp.goals.reduce((s, g) => s + (g.weightage || 0), 0);
          return (
            <div key={emp.employee_id} className="card" style={{ marginBottom: 16, padding: 0, overflow: 'hidden' }}>
              {/* Employee Header */}
              <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface2)' }}>
                <div>
                  <span style={{ fontWeight: 600, color: 'var(--text)', fontFamily: 'Syne' }}>{emp.employee_name}</span>
                  <span style={{ color: 'var(--text-3)', fontSize: 12, marginLeft: 10 }}>{emp.goals.length} goal(s) · Total: {totalW}%</span>
                </div>
                {hasSubmitted && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-success btn-sm" onClick={() => { setActionModal({ employee_id: emp.employee_id, action: 'approve' }); setComment(''); }}>
                      ✓ Approve All
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => { setActionModal({ employee_id: emp.employee_id, action: 'return' }); setComment(''); }}>
                      ↩ Return
                    </button>
                  </div>
                )}
              </div>
              <table className="table">
                <thead>
                  <tr>
                    <th>Thrust Area</th>
                    <th>Goal Title</th>
                    <th>UoM</th>
                    <th>Target</th>
                    <th>Weight</th>
                    <th>Status</th>
                    {user?.role === 'admin' && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {emp.goals.map(g => (
                    <tr key={g.id}>
                      <td style={{ fontSize: 11, color: 'var(--text-3)' }}>{g.thrust_area}</td>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text)' }}>{g.title}</div>
                        {g.manager_comment && <div style={{ fontSize: 11, color: 'var(--amber)', marginTop: 2 }}>💬 {g.manager_comment}</div>}
                        {g.is_shared && <span className="badge badge-blue" style={{ marginTop: 4 }}>Shared KPI</span>}
                      </td>
                      <td style={{ textTransform: 'uppercase', fontSize: 11 }}>{g.uom}</td>
                      <td>{g.target?.toLocaleString()}</td>
                      <td><span style={{ color: 'var(--accent)', fontWeight: 600 }}>{g.weightage}%</span></td>
                      <td>{STATUS_BADGE[g.status]}</td>
                      {user?.role === 'admin' && (
                        <td>
                          {g.is_locked && (
                            <button className="btn btn-ghost btn-sm" onClick={() => unlockGoal(g.id)}>🔓 Unlock</button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })
      )}
    </div>
  );
}
