import { useState, useEffect } from 'react';
import api from '../utils/api';
import { useToast } from '../utils/useToast.jsx';

const QUARTERS = ['Q1', 'Q2', 'Q3', 'Q4'];
const SCORE_COLOR = (score) => {
  if (!score && score !== 0) return 'var(--text-3)';
  if (score >= 100) return 'var(--green)';
  if (score >= 70) return 'var(--amber)';
  return 'var(--red)';
};

export default function TeamCheckins() {
  const [teamData, setTeamData] = useState([]);
  const [selectedQ, setSelectedQ] = useState('Q1');
  const [loading, setLoading] = useState(true);
  const [commentModal, setCommentModal] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast, ToastContainer } = useToast();

  const fetchData = async () => {
    try {
      const res = await api.get('/achievements/team');
      setTeamData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const addComment = async () => {
    setSaving(true);
    try {
      await api.post('/achievements/checkin-comment', {
        achievement_id: commentModal.achievement_id,
        comment: commentText,
      });
      toast('Check-in comment added!', 'success');
      setCommentModal(null);
      setCommentText('');
      fetchData();
    } catch (err) {
      toast(err.response?.data?.detail || 'Error', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: 32, color: 'var(--text-2)' }}>Loading…</div>;

  return (
    <div style={{ padding: 32 }}>
      <ToastContainer />

      {commentModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ width: 480 }}>
            <h3 style={{ fontFamily: 'Syne', fontSize: 18, marginBottom: 8 }}>Add Check-in Comment</h3>
            <p style={{ color: 'var(--text-2)', fontSize: 13, marginBottom: 16 }}>
              {commentModal.employee} · {commentModal.goal} · {selectedQ}
            </p>
            <div className="form-group">
              <label className="label">Comment</label>
              <textarea className="input" rows={4} value={commentText}
                onChange={e => setCommentText(e.target.value)}
                placeholder="Provide structured feedback on this quarter's progress…"
                style={{ resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => setCommentModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={addComment} disabled={saving || !commentText}>
                {saving ? 'Saving…' : 'Add Comment'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, marginBottom: 4 }}>Quarterly Check-ins</h2>
        <p style={{ color: 'var(--text-2)', fontSize: 13 }}>View team progress and add structured check-in comments</p>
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

      {teamData.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--text-3)' }}>
          No team achievement data yet.
        </div>
      ) : (
        teamData.map(emp => (
          <div key={emp.employee_id} className="card" style={{ marginBottom: 16, padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)' }}>
              <span style={{ fontWeight: 600, color: 'var(--text)', fontFamily: 'Syne' }}>{emp.employee_name}</span>
              <span style={{ color: 'var(--text-3)', fontSize: 12, marginLeft: 8 }}>{emp.goals.length} goal(s)</span>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Goal</th>
                  <th>Target</th>
                  <th>Weight</th>
                  <th>{selectedQ} Actual</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Check-in</th>
                </tr>
              </thead>
              <tbody>
                {emp.goals.map(goal => {
                  const ach = goal.achievements.find(a => a.quarter === selectedQ);
                  return (
                    <tr key={goal.goal_id}>
                      <td style={{ fontWeight: 500, color: 'var(--text)' }}>{goal.goal_title}</td>
                      <td>{goal.target?.toLocaleString()}</td>
                      <td><span style={{ color: 'var(--accent)', fontWeight: 600 }}>{goal.weightage}%</span></td>
                      <td>{ach?.actual != null ? ach.actual.toLocaleString() : <span style={{ color: 'var(--text-3)' }}>Not logged</span>}</td>
                      <td>
                        {ach?.score != null
                          ? <span style={{ fontWeight: 700, color: SCORE_COLOR(ach.score) }}>{ach.score.toFixed(1)}%</span>
                          : <span style={{ color: 'var(--text-3)' }}>—</span>}
                      </td>
                      <td>
                        {ach?.progress_status
                          ? <span className={ach.progress_status === 'completed' ? 'badge badge-green' : ach.progress_status === 'on_track' ? 'badge badge-blue' : 'badge badge-gray'}>
                              {ach.progress_status.replace('_', ' ')}
                            </span>
                          : <span style={{ color: 'var(--text-3)', fontSize: 12 }}>—</span>}
                      </td>
                      <td>
                        {ach ? (
                          <div>
                            <button className="btn btn-ghost btn-sm" onClick={() => setCommentModal({
                              achievement_id: ach.id,
                              employee: emp.employee_name,
                              goal: goal.goal_title,
                            })}>
                              💬 Add Comment
                            </button>
                            {ach.comments?.length > 0 && (
                              <div style={{ marginTop: 4 }}>
                                {ach.comments.map((c, i) => (
                                  <div key={i} style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>
                                    <span style={{ color: 'var(--accent)' }}>{c.manager}:</span> {c.comment}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : <span style={{ color: 'var(--text-3)', fontSize: 12 }}>No achievement logged</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  );
}
