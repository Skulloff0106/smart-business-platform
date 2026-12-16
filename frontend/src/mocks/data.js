// DEMO DATA ONLY. Used when VITE_USE_MOCKS=true. Feature components never import this file directly;
// they go through src/api/services.js.
import { money, todayIso } from '../lib/format.js';

export const business = { id: 'b-001', name: 'Lakeside Grocers', type: 'grocery', currency: 'INR' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const REVENUE_K = [412, 398, 455, 470, 502, 488, 531, 520, 566, 549, 612, 640];
const EXPENSE_K = [290, 281, 305, 318, 330, 326, 349, 341, 360, 355, 381, 392];

export const monthlySeries = MONTHS.map((month, i) => {
  const revenue = REVENUE_K[i] * 1000;
  const expenses = EXPENSE_K[i] * 1000;
  return { month, revenue, expenses, profit: revenue - expenses };
});

const sum = (rows, key) => rows.reduce((a, r) => a + r[key], 0);

export const expenseCategories = [
  { category: 'Salaries', amount: 1640000 },
  { category: 'Rent', amount: 1080000 },
  { category: 'Supplies', amount: 520000 },
  { category: 'Utilities', amount: 368000 },
  { category: 'Transport', amount: 220000 },
  { category: 'Marketing', amount: 200000 },
];

export const EXPENSE_CATEGORIES = expenseCategories.map((c) => c.category);

export const products = [
  { id: 'p-101', name: 'Basmati rice 5 kg', sku: 'GRC-RICE-5', category: 'Staples', stock: 42, reorderLevel: 20, unitCost: 420, price: 510 },
  { id: 'p-102', name: 'Toor dal 1 kg', sku: 'GRC-DAL-1', category: 'Staples', stock: 9, reorderLevel: 15, unitCost: 118, price: 145 },
  { id: 'p-103', name: 'Sunflower oil 1 L', sku: 'GRC-OIL-1', category: 'Cooking', stock: 26, reorderLevel: 12, unitCost: 132, price: 168 },
  { id: 'p-104', name: 'Full cream milk 1 L', sku: 'DAI-MLK-1', category: 'Dairy', stock: 4, reorderLevel: 10, unitCost: 58, price: 68 },
  { id: 'p-105', name: 'Tea powder 500 g', sku: 'GRC-TEA-5', category: 'Beverages', stock: 18, reorderLevel: 8, unitCost: 190, price: 240 },
  { id: 'p-106', name: 'Biscuits family pack', sku: 'SNK-BSC-F', category: 'Snacks', stock: 3, reorderLevel: 10, unitCost: 35, price: 45 },
];

export const invoices = [
  { id: 'inv-2601', number: 'INV-2601', customer: 'Meera Shah', date: '2026-12-02', amount: 2480, method: 'UPI', status: 'paid' },
  { id: 'inv-2602', number: 'INV-2602', customer: 'Rohan Mehta', date: '2026-12-05', amount: 860, method: 'Cash', status: 'paid' },
  { id: 'inv-2603', number: 'INV-2603', customer: 'Northside Café', date: '2026-12-08', amount: 12400, method: 'Bank transfer', status: 'pending' },
  { id: 'inv-2604', number: 'INV-2604', customer: 'Anita Rao', date: '2026-11-21', amount: 1575, method: 'Card', status: 'overdue' },
  { id: 'inv-2605', number: 'INV-2605', customer: 'Kiran Traders', date: '2026-12-11', amount: 6900, method: 'Bank transfer', status: 'pending' },
];

export const expenses = [
  { id: 'e-1', date: '2026-12-01', category: 'Rent', amount: 90000, note: 'December rent' },
  { id: 'e-2', date: '2026-12-03', category: 'Utilities', amount: 31000, note: 'Electricity' },
  { id: 'e-3', date: '2026-12-07', category: 'Supplies', amount: 42000, note: 'Bulk rice and oil order' },
  { id: 'e-4', date: '2026-12-10', category: 'Transport', amount: 14500, note: 'Delivery van fuel' },
  { id: 'e-5', date: '2026-12-12', category: 'Marketing', amount: 8000, note: 'Festive offer banner' },
];

let employees = [
  { id: 'emp-1', name: 'Priya Nair', role: 'Cashier', checkIn: '09:02', checkOut: null },
  { id: 'emp-2', name: 'Imran Khan', role: 'Stock clerk', checkIn: '08:55', checkOut: '17:10' },
  { id: 'emp-3', name: 'Dev Patel', role: 'Manager', checkIn: '08:40', checkOut: null },
  { id: 'emp-4', name: 'Sana Ali', role: 'Cashier', checkIn: null, checkOut: null },
  { id: 'emp-5', name: 'Vikram Singh', role: 'Delivery', checkIn: null, checkOut: null },
];

export const predictions = [
  { month: 'Jan 2027', expected: 690000, low: 640000, high: 735000 },
  { month: 'Feb 2027', expected: 655000, low: 602000, high: 701000 },
  { month: 'Mar 2027', expected: 712000, low: 650000, high: 760000 },
];

export const recommendations = [
  'Biscuits family pack: 3 in stock against a reorder level of 10. Order now.',
  'Toor dal is below its reorder level. Order about 20 units before the weekend.',
  'Full cream milk has 4 units left. Check the supplier for a same-day delivery slot.',
];

export function mockLogin(email) {
  const lower = email.toLowerCase();
  const role = lower.includes('manager') ? 'manager' : lower.includes('employee') ? 'employee' : 'owner';
  return {
    token: 'demo-token',
    user: {
      id: 'u-demo',
      name: email.split('@')[0],
      email,
      role,
      businessId: business.id,
      businessName: business.name,
      businessType: business.type,
    },
  };
}

export function mockRegister(form) {
  return {
    token: 'demo-token',
    user: { id: 'u-new', name: form.name, email: form.email, role: 'owner', businessId: null },
  };
}

export function mockCreateBusiness(form) {
  return { id: 'b-new', name: form.name, type: form.type, currency: form.currency ?? 'INR' };
}

export function dashboard() {
  const revenue = sum(monthlySeries, 'revenue');
  const expensesTotal = sum(monthlySeries, 'expenses');
  const profit = revenue - expensesTotal;
  return {
    kpis: {
      revenue,
      expenses: expensesTotal,
      profit,
      margin: revenue ? profit / revenue : 0,
      inventoryValue: products.reduce((a, p) => a + p.stock * p.unitCost, 0),
      lowStockCount: products.filter((p) => p.stock <= p.reorderLevel).length,
    },
    series: monthlySeries,
    expenseByCategory: expenseCategories,
    stock: products.map((p) => ({
      name: p.name.split(' ').slice(0, 2).join(' '),
      stock: p.stock,
      reorderLevel: p.reorderLevel,
    })),
  };
}

export function addProduct(p) {
  const item = {
    id: `p-${Date.now()}`,
    name: p.name,
    sku: p.sku,
    category: p.category || 'General',
    stock: Number(p.stock) || 0,
    reorderLevel: Number(p.reorderLevel) || 0,
    unitCost: Number(p.unitCost) || 0,
    price: Number(p.price) || 0,
  };
  products.push(item);
  return item;
}

export function addInvoice(inv) {
  const item = {
    id: `inv-${Date.now()}`,
    number: `INV-${2606 + invoices.length}`,
    customer: inv.customer,
    date: todayIso(),
    amount: Number(inv.amount) || 0,
    method: inv.method,
    status: 'pending',
  };
  invoices.unshift(item);
  return item;
}

export function addExpense(e) {
  const item = {
    id: `e-${Date.now()}`,
    date: e.date || todayIso(),
    category: e.category,
    amount: Number(e.amount) || 0,
    note: e.note || '',
  };
  expenses.unshift(item);
  return item;
}

export function attendanceToday() {
  return { date: todayIso(), rows: employees.map((e) => ({ ...e })) };
}

export function checkInEmployee(id) {
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  employees = employees.map((e) => (e.id === id ? { ...e, checkIn: hhmm } : e));
  return employees.find((e) => e.id === id);
}

export function reports(period) {
  if (period === 'daily') {
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((p, i) => {
      const revenue = 17000 + i * 900;
      const expensesDay = 11000 + (i % 3) * 700;
      return { period: p, revenue, expenses: expensesDay, profit: revenue - expensesDay, orders: 20 + i * 2 };
    });
  }
  if (period === 'weekly') {
    return ['Week 45', 'Week 46', 'Week 47', 'Week 48'].map((p, i) => {
      const revenue = 118000 + i * 6000;
      const expensesWk = 92000 + i * 2500;
      return { period: p, revenue, expenses: expensesWk, profit: revenue - expensesWk, orders: 140 + i * 9 };
    });
  }
  return monthlySeries.map((m) => ({
    period: `${m.month} 2026`,
    revenue: m.revenue,
    expenses: m.expenses,
    profit: m.profit,
    orders: Math.round(m.revenue / 850),
  }));
}

export function assistantAnswer(question) {
  const q = question.toLowerCase();
  const totalRevenue = sum(monthlySeries, 'revenue');
  const totalExpenses = sum(monthlySeries, 'expenses');
  if (q.includes('profit')) {
    return `Profit year to date is ${money(totalRevenue - totalExpenses)} on revenue of ${money(totalRevenue)}. (Demo answer. Live answers need the AI service.)`;
  }
  if (q.includes('expense')) {
    const top = [...expenseCategories].sort((a, b) => b.amount - a.amount)[0];
    return `Salaries are the largest expense at ${money(top.amount)} year to date. (Demo answer. Live answers need the AI service.)`;
  }
  if (q.includes('stock') || q.includes('reorder')) {
    const low = products.filter((p) => p.stock <= p.reorderLevel).map((p) => p.name);
    return `${low.length} products are at or below reorder level: ${low.join(', ')}. (Demo answer.)`;
  }
  return 'Demo mode can answer questions about profit, expenses and stock. Connect the AI service for open questions.';
}

