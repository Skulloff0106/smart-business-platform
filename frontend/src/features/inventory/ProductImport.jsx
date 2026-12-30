
import { useState } from 'react';
import Panel from '../../components/ui/Panel.jsx';
import {
  previewProductImport,
  importProducts,
} from '../../api/services.js';

const columns = [
  'product_name',
  'sku',
  'category',
  'cost_price',
  'selling_price',
  'opening_stock',
  'reorder_level',
];

export default function ProductImport({ onImported }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function template() {
    const csv = [
      columns.join(','),
      'Example product,SKU-001,General,100,150,10,5',
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = 'product-template.csv';
    a.click();

    URL.revokeObjectURL(url);
  }

  async function preview(e) {
    const file = e.target.files?.[0];
    e.target.value = '';

    if (!file) return;

    setRows([]);
    setError('');
    setMessage('');
    setBusy(true);

    try {
      const result = await previewProductImport(file);
      setRows(result);
    } catch (err) {
      setError(err.message || 'Preview failed.');
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!rows.length || busy) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await importProducts(rows);

      setMessage(`${result.count} products imported.`);
      setRows([]);

      if (onImported) {
        await onImported();
      }
    } catch (err) {
      setError(err.message || 'Import failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Import products">
      <div className="stack">
        <p className="muted">
          Upload a CSV or XLSX file (first worksheet) with up to 500 products.
          Existing SKUs are not overwritten; a duplicate cancels the import.
        </p>

        <div>
          <p className="section-label">Expected columns</p>

          <div className="code-list">
            {columns.map((column) => (
              <code key={column}>{column}</code>
            ))}
          </div>
        </div>

        <div className="form-actions start">
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={template}
          >
            Download CSV template
          </button>
        </div>

        <label className="file-drop">
          <span>Select CSV or Excel file</span>
          <input
            type="file"
            accept=".csv,.xlsx"
            disabled={busy}
            onChange={preview}
          />
        </label>

        {busy && rows.length === 0 && (
          <p className="muted" role="status">
            Reading file…
          </p>
        )}

        {error && (
          <div className="alert" role="alert">
            {error}
          </div>
        )}

        {message && (
          <p role="status">{message}</p>
        )}

        {rows.length > 0 && (
          <>
            <p className="section-label">
              Preview: {rows.length} products
            </p>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index}>
                      {columns.map((column) => (
                        <td key={column}>
                          {row[column] ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setRows([])}
              >
                Cancel
              </button>

              <button
                type="button"
                className="btn primary"
                disabled={busy}
                onClick={save}
              >
                {busy ? 'Importing…' : 'Confirm import'}
              </button>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
