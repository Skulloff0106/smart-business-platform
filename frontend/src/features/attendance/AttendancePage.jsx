import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';

export default function AttendancePage() {
  return (
    <>
      <PageHeader title="Attendance" description="Employee attendance tracking." />
      <Panel title="Attendance integration pending">
        <p className="muted">The attendance database migration and authenticated API endpoints are not part of the current backend contract yet. This page is intentionally read-only until those pieces are implemented and tested.</p>
      </Panel>
    </>
  );
}
