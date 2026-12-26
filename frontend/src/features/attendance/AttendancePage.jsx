import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import { useAuth } from '../../auth/AuthContext.jsx';
import { checkIn, checkOut, getAttendance, markAttendance } from '../../api/services.js';

const today = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };
const statusLabels = {
  PRESENT: 'Present',
  ABSENT: 'Absent',
  LATE: 'Late',
  ON_LEAVE: 'On leave',
  NOT_MARKED: 'Not marked',
};

function time(value) {
  if (!value) return '—';
  return new Date(String(value).replace(' ', 'T')).toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit',
  });
}

function duration(minutes = 0) {
  const value = Math.max(0, Number(minutes));
  return `${Math.floor(value / 60)}h ${value % 60}m`;
}

export default function AttendancePage() {
  const { user } = useAuth();
  const isManager = ['owner', 'manager'].includes(String(user?.role || '').toLowerCase());
  const [date, setDate] = useState(today);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [drafts, setDrafts] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getAttendance(date);
      setData(result);
      setDrafts(Object.fromEntries((result.attendance || []).map((row) => [
        row.user_id, { status: row.status === 'NOT_MARKED' ? 'PRESENT' : row.status, notes: row.notes || '' },
      ])));
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load attendance.');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const rows = data?.attendance || [];
  const self = rows.find((row) => Number(row.user_id) === Number(user?.id));
  const isToday = date === today();
  const summary = data?.summary || {};
  const cards = useMemo(() => [
    ['Employees', summary.total ?? 0],
    ['Present', summary.present ?? 0],
    ['Absent', summary.absent ?? 0],
    ['Late', summary.late ?? 0],
    ['On leave', summary.on_leave ?? 0],
  ], [summary]);

  async function runAction(action) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage('Attendance updated successfully.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Attendance action failed.');
    } finally {
      setBusy(false);
    }
  }

  function updateDraft(userId, key, value) {
    setDrafts((current) => ({
      ...current,
      [userId]: { ...current[userId], [key]: value },
    }));
  }

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Track employee attendance, working hours and daily check-ins."
        actions={<button className="btn" type="button" onClick={load} disabled={loading || busy}>Refresh</button>}
      />

      <Panel title="Daily attendance">
        <div className="attendance-toolbar">
          <label className="field">
            <span>Attendance date</span>
            <input type="date" value={date} max={today()} onChange={(event) => setDate(event.target.value)} />
          </label>
          {!isManager && isToday && (
            <div className="attendance-actions">
              <button className="btn primary" type="button" disabled={busy || Boolean(self?.check_in)} onClick={() => runAction(() => checkIn(date))}>
                {self?.check_in ? `Checked in ${time(self.check_in)}` : 'Check in'}
              </button>
              <button className="btn" type="button" disabled={busy || !self?.check_in || Boolean(self?.check_out)} onClick={() => runAction(() => checkOut(date))}>
                {self?.check_out ? `Checked out ${time(self.check_out)}` : 'Check out'}
              </button>
            </div>
          )}
          {isManager && isToday && (
            <div className="attendance-actions">
              <button className="btn primary" type="button" disabled={busy || Boolean(self?.check_in)} onClick={() => runAction(() => checkIn(date))}>
                {self?.check_in ? `Checked in ${time(self.check_in)}` : 'My check-in'}
              </button>
              <button className="btn" type="button" disabled={busy || !self?.check_in || Boolean(self?.check_out)} onClick={() => runAction(() => checkOut(date))}>
                {self?.check_out ? `Checked out ${time(self.check_out)}` : 'My check-out'}
              </button>
            </div>
          )}
        </div>

        {error && <p className="alert attendance-alert">{error}</p>}
        {message && <p className="note attendance-alert">{message}</p>}

        <div className="kpis attendance-kpis">
          {cards.map(([label, value]) => (
            <div className="kpi" key={label}>
              <span className="kpi-label">{label}</span>
              <strong className="kpi-value">{value}</strong>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title={isManager ? 'Employee attendance records' : 'My attendance'}>
        {loading ? <div className="state">Loading attendance…</div> : rows.length === 0 ? (
          <div className="state">No employee records found for this business.</div>
        ) : (
          <div className="table-wrap">
            <table className="table attendance-table">
              <thead>
                <tr>
                  <th>Employee</th><th>Status</th><th>Check-in</th><th>Check-out</th><th>Working time</th>
                  {isManager && <th>Update status</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const draft = drafts[row.user_id] || { status: 'PRESENT', notes: '' };
                  const ownRow = Number(row.user_id) === Number(user?.id);
                  return (
                    <tr key={row.user_id}>
                      <td>
                        <strong>{row.name}</strong>
                        <small className="attendance-email">{row.email}</small>
                      </td>
                      <td><span className={`attendance-status status-${String(row.status).toLowerCase()}`}>{statusLabels[row.status] || row.status}</span></td>
                      <td>{time(row.check_in)}</td>
                      <td>{time(row.check_out)}</td>
                      <td>{duration(row.worked_minutes)}</td>
                      {isManager && (
                        <td>
                          <div className="attendance-edit">
                            <select aria-label={`Status for ${row.name}`} value={draft.status} onChange={(event) => updateDraft(row.user_id, 'status', event.target.value)}>
                              <option value="PRESENT">Present</option>
                              <option value="ABSENT">Absent</option>
                              <option value="LATE">Late</option>
                              <option value="ON_LEAVE">On leave</option>
                            </select>
                            <button
                              className="btn small"
                              type="button"
                              disabled={busy}
                              onClick={() => runAction(() => markAttendance({ userId: row.user_id, date, ...draft }))}
                            >Save</button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <p className="muted attendance-footnote">
        {isManager
          ? 'Owners and managers can update daily employee statuses. Employees can view their own records and record their check-in and check-out.'
          : 'Your attendance history and daily working time are shown here.'}
      </p>
    </>
  );
}
