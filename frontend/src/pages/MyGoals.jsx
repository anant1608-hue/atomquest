import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../utils/useToast.jsx';

const UOM_OPTIONS = [
  { value: 'min', label: 'Min — Higher is Better (e.g. Sales Revenue)' },
  { value: 'max', label: 'Max — Lower is Better (e.g. TAT, Cost)' },
  { value: 'timeline', label: 'Timeline — Date Based Completion' },
  { value: 'zero', label: 'Zero — Zero = Success (e.g. Safety Incidents)' },
];

const STATUS_BADGE = {
  draft: <span className="badge badge-gray">Draft</span>,
  submitted: <span className="badge badge-blue">Submitted</span>,
  approved: <span className="badge badge-green">Approved</span>,
  returned: <span className="badge badge-red">Returned</span>,
};

function GoalModal({ goal, thrustAreas, onSave, onClose }) {
  const [form, setForm] = useState(goal || {
    thrust_area: '', title: '', description: '', uom: 'min', target: '', weightage: '', cycle_year: 2024
  });
  const [saving, setSaving] = useState(false);
  const { toast, ToastContainer } = useToast();

  const handleSubmit = async () => {
    if (!form.thrust_area || !form.title || !form.uom || !form.target || !form.weightage) {
      toast('Please fill all required fields', 'error'); return;
    }
    if (parseFloat(form.weightage) < 10) {
      toast('Minimum weightage is 10%', 'error'); return;
    }
    setSaving(true);
    try {
      if (goal?.id) {
        await api.put(`/goals/${goal.id}`, form);
      } else {
        await api.post('/goals/', form);
      }
      onSave();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error saving goal', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <ToastContainer />
      <div className="modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontFamily: 'Syne', fontSize: 18 }}>{goal?.id ? 'Edit Goal' : 'Add Goal'}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <div className="form-group">
          <label className="label">Thrust Area *</label>
          <select className="input" value={form.thrust_area} onChange={e => setForm({ ...form, thrust_area: e.target.value })}>
            <option value="">Select thrust area…</option>
            {thrustAreas.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="label">Goal Title *</label>
          <input className="input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Achieve ₹50L quarterly revenue" />
        </div>

        <div className="form-group">
          <label className="label">Description</label>
          <textarea className="input" rows={2} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional details…" style={{ resize: 'vertical' }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label className="label">Unit of Measurement *</label>
            <select className="input" value={form.uom} onChange={e => setForm({ ...form, uom: e.target.value })}>
              {UOM_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Target *</label>
            <input className="input" type="number" value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} placeholder="e.g. 5000000" />
          </div>
        </div>

        <div className="form-group">
          <label className="label">Weightage % * (min 10%)</label>
          <input className="input" type="number" min="10" max="100" value={form.weightage} onChange={e => setForm({ ...form, weightage: e.target.value })} placeholder="e.g. 25" />
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 8 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save Goal'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MyGoals() {
  const [goals, setGoals] = useState([]);
  const [thrustAreas, setThrustAreas] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { toast, ToastContainer } = useToast();

  const fetchGoals = async () => {
    try {
      const [g, t] = await Promise.all([api.get('/goals/my'), api.get('/goals/thrust-areas')]);
      setGoals(g.data);
      setThrustAreas(t.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchGoals(); }, []);

  const totalWeightage = goals.reduce((s, g) => s + (g.weightage || 0), 0);
  const draftGoals = goals.filter(g => g.status === 'draft' || g.status === 'returned');
  const hasSubmittable = draftGoals.length > 0;
  const weightageOk = Math.abs(totalWeightage - 100) < 0.01;

  const deleteGoal = async (id) => {
    if (!confirm('Delete this goal?')) return;
    try { await api.delete(`/goals/${id}`); fetchGoals(); toast('Goal deleted', 'success'); }
    catch (err) { toast(err.response?.data?.detail || 'Error', 'error'); }
  };

  const submitGoals = async () => {
    setSubmitting(true);
    try {
      await api.post('/goals/submit');
      toast('Goals submitted for approval!', 'success');
      fetchGoals();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error submitting', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  return (
    <div style={{ padding: 32, maxWidth: 900 }}>
      <ToastContainer />
      {showModal && (
        <GoalModal
          goal={editGoal}
          thrustAreas={thrustAreas}
          onSave={() => { setShowModal(false); setEditGoal(null); fetchGoals(); toast('Goal saved!', 'success'); }}
          onClose={() => { setShowModal(false); setEditGoal(null); }}
        />
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>My Goal Sheet</h2>
          <p style={{ color: 'var(--text-2)', fontSize: 13 }}>FY 2024 · Max 8 goals · Weightage must total 100%</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {goals.length < 8 && (
            <button className="btn btn-ghost" onClick={() => { setEditGoal(null); setShowModal(true); }}>
              + Add Goal
            </button>
          )}
          {hasSubmittable && (
            <button className="btn btn-primary" onClick={submitGoals} disabled={submitting || !weightageOk}
              title={!weightageOk ? `Total weightage = ${totalWeightage}% (must be 100%)` : ''}>
              {submitting ? 'Submitting…' : 'Submit for Approval'}
            </button>
          )}
        </div>
      </div>

      {/* Weightage Bar */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Total Weightage</span>
          <span style={{
            fontSize: 13, fontWeight: 600,
            color: weightageOk ? 'var(--green)' : totalWeightage > 100 ? 'var(--red)' : 'var(--amber)'
          }}>
            {totalWeightage.toFixed(1)}% / 100%
          </span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{
            width: `${Math.min(totalWeightage, 100)}%`,
            background: weightageOk ? 'var(--green)' : totalWeightage > 100 ? 'var(--red)' : 'var(--amber)'
          }} />
        </div>
        {!weightageOk && <p style={{ color: 'var(--amber)', fontSize: 11, marginTop: 6 }}>
          {totalWeightage < 100
            ? `Add ${(100 - totalWeightage).toFixed(1)}% more weightage to submit`
            : `Reduce by ${(totalWeightage - 100).toFixed(1)}% before submitting`}
        </p>}
      </div>

      {/* Goals Table */}
      {goals.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-3)' }}>
          <div style={{ fontSize: 32, marginBottom: 12 }}>🎯</div>
          <p>No goals yet. Add your first goal to get started.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Thrust Area</th>
                <th>Goal Title</th>
                <th>UoM</th>
                <th>Target</th>
                <th>Weight</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {goals.map(g => (
                <tr key={g.id}>
                  <td><span style={{ fontSize: 11, color: 'var(--text-3)' }}>{g.thrust_area}</span></td>
                  <td>
                    <div style={{ fontWeight: 500, color: 'var(--text)', fontSize: 13 }}>{g.title}</div>
                    {g.is_shared && <span className="badge badge-blue" style={{ marginTop: 4 }}>Shared</span>}
                    {g.manager_comment && <div style={{ fontSize: 11, color: 'var(--amber)', marginTop: 3 }}>💬 {g.manager_comment}</div>}
                  </td>
                  <td><span style={{ textTransform: 'uppercase', fontSize: 11, color: 'var(--text-2)' }}>{g.uom}</span></td>
                  <td style={{ color: 'var(--text)' }}>{g.target?.toLocaleString()}</td>
                  <td><span style={{ fontWeight: 600, color: 'var(--accent)' }}>{g.weightage}%</span></td>
                  <td>{STATUS_BADGE[g.status]}</td>
                  <td>
                    {!g.is_locked && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setEditGoal(g); setShowModal(true); }}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteGoal(g.id)}>Del</button>
                      </div>
                    )}
                    {g.is_locked && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>🔒 Locked</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
