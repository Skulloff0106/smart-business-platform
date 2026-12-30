import { useState } from 'react';
import ProductImport from './ProductImport.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Panel from '../../components/ui/Panel.jsx';
import DataTable from '../../components/ui/DataTable.jsx';
import StatusBadge from '../../components/ui/StatusBadge.jsx';
import { AsyncBoundary, ErrorState } from '../../components/ui/States.jsx';
import { useAsync } from '../../lib/useAsync.js';
import { getProducts, createProduct } from '../../api/services.js';
import { money, number } from '../../lib/format.js';

const blank = { name: '', sku: '', category: '', stock: '', reorderLevel: '', unitCost: '', price: '' };

function stockStatus(p) {
  if (p.stock <= 0) return { tone: 'neg', label: 'Out of stock' };
  if (p.stock <= p.reorderLevel) return { tone: 'warn', label: 'Reorder' };
  return { tone: 'pos', label: 'In stock' };
}

export default function InventoryPage() {
  const state = useAsync(getProducts);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function onAdd(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.sku.trim()) return setError('Product name and SKU are required.');
    setError(null);
    setSaving(true);
    try {
      await createProduct(form);
      setForm(blank);
      state.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const columns = [
    { key: 'name', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'category', label: 'Category' },
    { key: 'stock', label: 'Stock', align: 'right' },
    { key: 'reorderLevel', label: 'Reorder at', align: 'right' },
    { key: 'value', label: 'Stock value', align: 'right', render: (p) => money(p.stock * p.unitCost) },
    {
      key: 'status',
      label: 'Status',
      render: (p) => {
        const s = stockStatus(p);
        return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
      },
    },
  ];

  return (
    <>
      <PageHeader title="Inventory" description="Stock levels, reorder points and value on hand." />
      <div className="grid-2 is-equal">
        <Panel title="Products" className="span-2">
          <AsyncBoundary status={state.status} error={state.error} onRetry={state.reload}>
            <DataTable columns={columns} rows={state.data ?? []} rowKey="id" />
          </AsyncBoundary>
        </Panel>

        <ProductImport onImported={state.reload} />

        <Panel title="Add product">
          <form onSubmit={onAdd} className="stack">
            <label className="field"><span>Product name</span>
              <input required value={form.name} onChange={set('name')} /></label>
            <label className="field"><span>SKU</span>
              <input required value={form.sku} onChange={set('sku')} /></label>
            <label className="field"><span>Category</span>
              <input value={form.category} onChange={set('category')} /></label>
            <div className="row">
              <label className="field"><span>Opening stock</span>
                <input type="number" min="0" value={form.stock} onChange={set('stock')} /></label>
              <label className="field"><span>Reorder at</span>
                <input type="number" min="0" value={form.reorderLevel} onChange={set('reorderLevel')} /></label>
            </div>
            <div className="row">
              <label className="field"><span>Unit cost (₹)</span>
                <input type="number" min="0" step="0.01" value={form.unitCost} onChange={set('unitCost')} /></label>
              <label className="field"><span>Selling price (₹)</span>
                <input type="number" min="0" step="0.01" value={form.price} onChange={set('price')} /></label>
            </div>
            {error && <div className="alert" role="alert">{error}</div>}
            <button className="btn primary btn-block" disabled={saving}>{saving ? 'Saving…' : 'Add product'}</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
