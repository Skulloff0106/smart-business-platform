
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createEmployee,
  getEmployees,
  importEmployees,
  previewEmployeeXlsx,
  resetEmployeePassword,
  updateEmployee,
} from '../../api/services.js';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import { Loading, EmptyState } from '../../components/ui/States.jsx';

const blank = { name: '', email: '', role: 'Employee' };

function parseCsv(text) {
  const records = [];
  let row = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const n = text[i + 1];

    if (c === '"' && quoted && n === '"') {
      value += '"';
      i++;
    } else if (c === '"') {
      quoted = !quoted;
    } else if (c === ',' && !quoted) {
      row.push(value);
      value = '';
    } else if ((c === '\n' || c === '\r') && !quoted) {
      if (c === '\r' && n === '\n') i++;
      row.push(value);
      if (row.some(v => v.trim())) records.push(row);
      row = [];
      value = '';
    } else {
      value += c;
    }
  }

  row.push(value);
  if (row.some(v => v.trim())) records.push(row);

  if (records.length < 2) {
    throw new Error('CSV needs a header row and at least one employee.');
  }

  const headers = records.shift().map(h => h.trim().toLowerCase());

  if (!headers.includes('name') || !headers.includes('email')) {
    throw new Error('CSV headers must include name and email. Role is optional.');
  }

  return records.map(cells => ({
    name: cells[headers.indexOf('name')] || '',
    email: cells[headers.indexOf('email')] || '',
    role: headers.includes('role')
      ? cells[headers.indexOf('role')] || 'Employee'
      : 'Employee',
  }));
}

function validate(rows) {
  const seen = new Set();

  return rows.map((r, i) => {
    const name = String(r.name || '').trim();
    const email = String(r.email || '').trim().toLowerCase();
    const role = String(r.role || 'Employee').trim();

    let issue = '';

    if (!name || name.length > 100) {
      issue = 'Name required (max 100 characters).';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      issue = 'Invalid email.';
    } else if (!['Manager', 'Employee'].includes(role)) {
      issue = 'Role must be Manager or Employee.';
    } else if (seen.has(email)) {
      issue = 'Duplicate email in file.';
    }

    seen.add(email);

    return {
      ...r,
      name,
      email,
      role,
      _row: i + 2,
      _issue: issue,
    };
  });
}

export default function EmployeesPage(){
  const [employees,setEmployees]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const [form,setForm]=useState(blank),[editing,setEditing]=useState(null),[saving,setSaving]=useState(false);
  const [rows,setRows]=useState([]),[importing,setImporting]=useState(false),[report,setReport]=useState(null),[credentials,setCredentials]=useState([]);
  const fileRef=useRef(null);
  const [resetting,setResetting]=useState(null);
  // Owner-only. The new temporary password is shown once in the credentials panel.
  async function resetPassword(e){if(!window.confirm(`Reset the password for ${e.name}? Their current password will stop working.`))return;setError('');setResetting(e.id);try{const r=await resetEmployeePassword(e.id);setCredentials([{name:e.name,email:e.email,password:r.temporary_password}]);}catch(err){setError(err.message||'Could not reset password.');}finally{setResetting(null);}}
  async function refresh(){setLoading(true);try{setEmployees(await getEmployees());setError('');}catch(e){setError(e.message||'Could not load employees.');}finally{setLoading(false);}}
  useEffect(()=>{refresh();},[]);
  const checked=useMemo(()=>validate(rows),[rows]), invalid=checked.filter(r=>r._issue).length;
  async function submit(e){e.preventDefault();setSaving(true);setError('');try{
    const payload={name:form.name.trim(),email:form.email.trim().toLowerCase(),role:form.role};
    if(editing){await updateEmployee(editing.id,payload);setEditing(null);}
    else{const r=await createEmployee(payload);setCredentials([{name:r.employee.name,email:r.employee.email,password:r.temporary_password}]);}
    setForm(blank);await refresh();
  }catch(err){setError(err.message||'Could not save employee.');}finally{setSaving(false);}}
  function edit(e){setEditing(e);setForm({name:e.name,email:e.email,role:e.role});window.scrollTo({top:0,behavior:'smooth'});}
  async function selectFile(file){setError('');setRows([]);setReport(null);setCredentials([]);if(!file)return;try{
    if(file.name.toLowerCase().endsWith('.csv'))setRows(parseCsv(await file.text()));
    else if(file.name.toLowerCase().endsWith('.xlsx'))setRows(await previewEmployeeXlsx(file));
    else throw new Error('Choose a .csv or .xlsx file.');
  }catch(e){setError(e.message||'Could not read import file.');}}
  async function runImport(){if(invalid||!checked.length)return;setImporting(true);setError('');try{
    const r=await importEmployees(checked.map(({name,email,role})=>({name,email,role})));
    setReport(r);setCredentials(r.results.filter(x=>x.status==='created').map(x=>({name:x.name,email:x.email,password:x.temporary_password})));
    setRows([]);if(fileRef.current)fileRef.current.value='';await refresh();
  }catch(e){setError(e.message||'Import failed.');}finally{setImporting(false);}}
  function downloadReport(){if(!report)return;const cols=['row','name','email','role','status','message'];const csv=[cols.join(','),...report.results.map(r=>cols.map(k=>`"${String(r[k]??'').replaceAll('"','""')}"`).join(','))].join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='nexora-employee-import-report.csv';a.click();URL.revokeObjectURL(url);}
  return <>
    <PageHeader title="Employee management" description="Create login accounts, manage team roles, and import employees."/>
    {error&&<div className="alert" role="alert">{error}</div>}

  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [rows, setRows] = useState([]);
  const [importing, setImporting] = useState(false);
  const [report, setReport] = useState(null);
  const [credentials, setCredentials] = useState([]);

  const [resetting, setResetting] = useState(null);
  const fileRef = useRef(null);

  async function refresh() {
    setLoading(true);

    try {
      setEmployees(await getEmployees());
      setError('');
    } catch (err) {
      setError(err.message || 'Could not load employees.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const checked = useMemo(() => validate(rows), [rows]);
  const invalid = checked.filter(r => r._issue).length;

  async function submit(e) {
    e.preventDefault();

    if (saving) return;

    setSaving(true);
    setError('');

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
      };

      if (editing) {
        await updateEmployee(editing.id, payload);
        setEditing(null);
      } else {
        const result = await createEmployee(payload);

        setCredentials([{
          name: result.employee.name,
          email: result.employee.email,
          password: result.temporary_password,
        }]);
      }

      setForm(blank);
      await refresh();
    } catch (err) {
      setError(err.message || 'Could not save employee.');
    } finally {
      setSaving(false);
    }
  }

  function edit(employee) {
    setEditing(employee);
    setForm({
      name: employee.name,
      email: employee.email,
      role: employee.role,
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function resetPassword(employee) {
    if (!window.confirm(
      `Reset the password for ${employee.name}? Their current password will stop working.`
    )) return;

    setError('');
    setResetting(employee.id);

    try {
      const result = await resetEmployeePassword(employee.id);

      setCredentials([{
        name: employee.name,
        email: employee.email,
        password: result.temporary_password,
      }]);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setResetting(null);
    }
  }

  async function selectFile(file) {
    setError('');
    setRows([]);
    setReport(null);
    setCredentials([]);

    if (!file) return;

    try {
      if (file.name.toLowerCase().endsWith('.csv')) {
        setRows(parseCsv(await file.text()));
      } else if (file.name.toLowerCase().endsWith('.xlsx')) {
        setRows(await previewEmployeeXlsx(file));
      } else {
        throw new Error('Choose a .csv or .xlsx file.');
      }
    } catch (err) {
      setError(err.message || 'Could not read import file.');
    }
  }

  async function runImport() {
    if (invalid || !checked.length || importing || checked.length > 500) {
      return;
    }

    setImporting(true);
    setError('');

    try {
      const result = await importEmployees(
        checked.map(({ name, email, role }) => ({
          name,
          email,
          role,
        }))
      );

      setReport(result);

      setCredentials(
        result.results
          .filter(item => item.status === 'created')
          .map(item => ({
            name: item.name,
            email: item.email,
            password: item.temporary_password,
          }))
      );

      setRows([]);

      if (fileRef.current) {
        fileRef.current.value = '';
      }

      await refresh();
    } catch (err) {
      setError(err.message || 'Import failed.');
    } finally {
      setImporting(false);
    }
  }

  function downloadTemplate() {
    const csv = [
      'name,email,role',
      'Aarav Patel,aarav@example.com,Employee',
      'Diya Shah,diya@example.com,Manager',
    ].join('\r\n');

    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    );

    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-employees-template.csv';
    a.click();

    URL.revokeObjectURL(url);
  }

  function downloadReport() {
    if (!report) return;

    const columns = ['row', 'name', 'email', 'role', 'status', 'message'];

    const csv = [
      columns.join(','),
      ...report.results.map(item =>
        columns
          .map(key =>
            `"${String(item[key] ?? '').replaceAll('"', '""')}"`
          )
          .join(',')
      ),
    ].join('\r\n');

    const url = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    );

    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-employee-import-report.csv';
    a.click();

    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader
        title="Employee management"
        description="Create login accounts, manage team roles, and import employees."
      />

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      <Panel title={editing ? 'Edit employee' : 'Add employee manually'}>
        <form className="form-grid" onSubmit={submit}>
          <label className="field">
            <span>Full name</span>
            <input
              required
              maxLength="100"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Email / login ID</span>
            <input
              required
              type="email"
              maxLength="150"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />
          </label>

          <label className="field">
            <span>Role</span>
            <select
              value={form.role}
              onChange={e => setForm({ ...form, role: e.target.value })}
            >
              <option>Employee</option>
              <option>Manager</option>
            </select>
          </label>

          <div className="form-actions">
            {editing && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setEditing(null);
                  setForm(blank);
                }}
              >
                Cancel
              </button>
            )}

            <button className="btn primary" disabled={saving}>
              {saving
                ? 'Saving…'
                : editing
                  ? 'Save changes'
                  : 'Create login account'}
            </button>
          </div>
        </form>

        {!editing && (
          <p className="muted field-hint">
            A temporary password is generated and shown once after account
            creation. Share it privately with the employee.
          </p>
        )}
      </Panel>

      <Panel title="Import employees">
        <div className="stack">
          <p className="muted">
            Upload CSV or Excel (.xlsx). Required columns: <strong>name</strong>,
            <strong> email</strong>. Optional: <strong>role</strong> (Manager or
            Employee). Maximum 500 rows.
          </p>

          <div className="form-actions start">
            <button
              className="btn"
              type="button"
              onClick={downloadTemplate}
            >
              Download template
            </button>
          </div>

          <label className="file-drop">
            <span>Select CSV or Excel file</span>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx"
              onChange={e => selectFile(e.target.files?.[0])}
            />
          </label>

          {rows.length > 0 && (
            <>
              <p className="section-label">
                {checked.length} rows · {checked.length - invalid} valid · {invalid} invalid
              </p>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Validation</th>
                    </tr>
                  </thead>

                  <tbody>
                    {checked.map(row => (
                      <tr key={row._row}>
                        <td>{row._row}</td>
                        <td>{row.name}</td>
                        <td>{row.email}</td>
                        <td>{row.role}</td>
                        <td>
                          {row._issue ? (
                            <span className="badge badge-neg">
                              {row._issue}
                            </span>
                          ) : (
                            <span className="badge badge-pos">Ready</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="form-actions">
                <button
                  className="btn"
                  type="button"
                  disabled={importing}
                  onClick={() => {
                    setRows([]);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                >
                  Cancel
                </button>

                <button
                  className="btn primary"
                  type="button"
                  disabled={invalid > 0 || importing || rows.length > 500}
                  onClick={runImport}
                >
                  {importing ? 'Importing…' : `Import ${rows.length} employees`}
                </button>
              </div>
            </>
          )}

          {report && (
            <div className="note">
              Import complete: {report.summary.created} created,{' '}
              {report.summary.failed} failed.
              {' '}
              <button
                className="btn small"
                type="button"
                onClick={downloadReport}
              >
                Download result report
              </button>
            </div>
          )}
        </div>
      </Panel>

      {credentials.length > 0 && (
        <Panel title="Temporary login credentials">
          <div className="stack">
            <p className="note">
              Shown once. Securely share these passwords now; they are not
              included in the downloadable import report.
            </p>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Email</th>
                    <th>Temporary password</th>
                  </tr>
                </thead>

                <tbody>
                  {credentials.map(item => (
                    <tr key={item.email}>
                      <td>{item.name}</td>
                      <td>{item.email}</td>
                      <td><code>{item.password}</code></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="form-actions start">
              <button
                className="btn"
                type="button"
                onClick={() =>
                  navigator.clipboard?.writeText(
                    credentials
                      .map(item =>
                        `${item.name}\t${item.email}\t${item.password}`
                      )
                      .join('\n')
                  )
                }
              >
                Copy credentials
              </button>

              <button
                className="btn ghost"
                type="button"
                onClick={() => setCredentials([])}
              >
                Hide credentials
              </button>
            </div>
          </div>
        </Panel>
      )}

      <Panel
        title="Business team"
        actions={<span className="muted">{employees.length} members</span>}
        flush
      >
        {loading ? (
          <Loading />
        ) : employees.length === 0 ? (
          <EmptyState
            title="No team members yet"
            body="Add an employee manually, or import a CSV or Excel file to add your team in one step."
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {employees.map(employee => (
                  <tr key={employee.id}>
                    <td>{employee.name}</td>
                    <td>{employee.email}</td>
                    <td>
                      <span className="badge badge-neutral">
                        {employee.role}
                      </span>
                    </td>
                    <td>
                      <div className="form-actions start">
                        <button
                          className="btn small"
                          type="button"
                          onClick={() => edit(employee)}
                        >
                          Edit
                        </button>

                        <button
                          className="btn small"
                          type="button"
                          disabled={resetting !== null}
                          onClick={() => resetPassword(employee)}
                        >
                          {resetting === employee.id
                            ? 'Resetting…'
                            : 'Reset password'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
