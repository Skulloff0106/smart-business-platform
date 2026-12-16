import { useState } from 'react';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { AsyncBoundary } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getAttendance, checkIn } from '../../api/services.js';

function attendanceStatus(r) {
  if (!r.checkIn) return { tone: 'neutral', label: 'Not checked in' };
  if (!r.checkOut) return { tone: 'pos', label: 'In' };
  return { tone: 'neutral', label: 'Checked out' };
}

export default function AttendancePage() {
  const state = useAsync(getAttendance);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  async function onCheckIn(id) {
    setError(null);
    setBusyId(id);
    try {
      await checkIn(id);
      state.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const columns = [
    { key: 'name', label: 'Employee' },
    { key: 'role', label: 'Role' },
    { key: 'checkIn', label: 'Check in', render: (r) => r.checkIn ?? '—' },
    { key: 'checkOut', label: 'Check out', render: (r) => r.checkOut ?? '—' },
    {
      key: 'status',
      label: 'Status',
      render: (r) => {
        const s = attendanceStatus(r);
        return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
      },
    },
    {
      key: 'action',
      label: '',
      align: 'right',
      render: (r) =>
        r.checkIn ? null : (
          <button className="btn small" onClick={() => onCheckIn(r.id)} disabled={busyId === r.id}>
            {busyId === r.id ? 'Saving…' : 'Check in'}
          </button>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Attendance"
        description={state.data ? `Today, ${state.data.date}` : 'Today'}
      />
      {error && <div className="alert" role="alert">{error}</div>}
      <Panel title="Staff today">
        <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
          <DataTable columns={columns} rows={state.data?.rows ?? []} rowKey="id" />
        </AsyncBoundary>
      </Panel>
    </>
  );
}
