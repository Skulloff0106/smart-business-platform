import { api } from './client.js';
import { config } from '../config/env.js';
import * as mock from '../mocks/data.js';

const base = () => {
  const user = JSON.parse(localStorage.getItem('sbp_user') || 'null');
  if (!user?.businessId) throw new Error('No business selected. Complete business setup first.');
  return `/businesses/${user.businessId}`;
};

const get = async (url, params) => (await api.get(url, { params })).data;
const post = async (url, body) => (await api.post(url, body)).data;

const delay = (ms = 200) => new Promise(resolve => setTimeout(resolve, ms));

export async function login(email, password) {
  if (config.useMocks) {
    await delay();
    return mock.mockLogin(email);
  }

  const response = await post('/login', { email, password });
  const token = response.access_token;
  if (!token) throw new Error('Backend did not return an access token.');

  const membershipResponse = await api.get('/businesses', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const membership = membershipResponse.data;
  const business = membership.businesses?.[0] ?? null;
  const u = response.user;

  return {
    token,
    user: {
      id: Number(u.id),
      name: u.name,
      email: u.email,
      role: business?.role ?? null,
      businessId: business ? Number(business.id) : null,
      businessName: business?.business_name ?? null,
      businessType: business?.business_type ?? null,
    },
  };
}

export async function register(form) {
  if (config.useMocks) {
    await delay();
    return mock.mockRegister(form);
  }

  await post('/register', {
    name: form.name,
    email: form.email,
    password: form.password,
  });

  return login(form.email, form.password);
}

export async function createBusiness(form) {
  if (config.useMocks) {
    await delay();
    return mock.mockCreateBusiness(form);
  }

  const result = await post('/businesses', {
    business_name: form.name,
    business_type: form.type,
  });

  const b = result.business;
  return {
    id: Number(b.id),
    name: b.business_name,
    type: b.business_type,
    role: b.role ?? 'Owner',
  };
}

export async function logout() {
  if (!config.useMocks) await post('/logout', {});
}

export async function getProducts() {
  if (config.useMocks) {
    await delay();
    return mock.products;
  }

  const root = base();
  const [productData, stockData] = await Promise.all([
    get(`${root}/products`),
    get(`${root}/stock`),
  ]);

  const stockByProduct = new Map(
    (stockData.stock ?? []).map(s => [Number(s.product_id), s])
  );

  return (productData.products ?? []).map(p => {
    const s = stockByProduct.get(Number(p.id));
    return {
      id: Number(p.id),
      name: p.product_name,
      sku: p.sku,
      category: p.category ?? 'Uncategorized',
      stock: Number(s?.quantity ?? 0),
      reorderLevel: Number(s?.reorder_level ?? 0),
      unitCost: Number(p.cost_price ?? 0),
      price: Number(p.selling_price ?? 0),
    };
  });
}

export async function createProduct(form) {
  if (config.useMocks) {
    await delay();
    return mock.addProduct(form);
  }

  const root = base();
  const result = await post(`${root}/products`, {
    product_name: form.name,
    sku: form.sku,
    category: form.category || null,
    cost_price: Number(form.unitCost || 0),
    selling_price: Number(form.price || 0),
    reorder_level: Number(form.reorderLevel || 0),
  });

  const quantity = Number(form.stock || 0);
  if (quantity > 0) {
    await post(`${root}/stock/in`, {
      product_id: Number(result.product_id),
      quantity,
      reference: 'Opening stock',
    });
  }

  return result;
}

export async function getExpenses() {
  if (config.useMocks) {
    await delay();
    return mock.expenses;
  }

  const result = await get(`${base()}/expenses`);
  return (result.expenses ?? []).map(e => ({
    id: Number(e.id),
    date: e.expense_date,
    category: e.category,
    note: e.description,
    amount: Number(e.amount),
  }));
}

export async function createExpense(form) {
  if (config.useMocks) {
    await delay();
    return mock.addExpense(form);
  }

  return post(`${base()}/expenses`, {
    category: form.category,
    description: form.note || form.description || form.category,
    amount: Number(form.amount),
    expense_date: form.date,
    payment_method: 'CASH',
  });
}

export async function getInvoices() {
  if (config.useMocks) {
    await delay();
    return mock.invoices;
  }

  const result = await get(`${base()}/reports/sales`);
  return (result.sales ?? []).map(i => ({
    id: Number(i.id),
    number: i.invoice_number,
    customer: i.customer_name ?? 'Walk-in customer',
    date: i.invoice_date,
    amount: Number(i.subtotal),
    total: Number(i.total_amount),
    method: '-',
    status: i.status === 'PAID'
      ? 'paid'
      : i.status === 'VOID' ? 'overdue' : 'pending',
  }));
}

export async function createInvoice(form) {
  if (config.useMocks) {
    await delay();
    return mock.addInvoice(form);
  }

  const root = base();
  const customerName = String(form.customer || '').trim();
  let customerId = null;

  if (customerName) {
    const customerData = await get(`${root}/customers`);
    const existing = (customerData.customers ?? []).find(
      c => c.customer_name.toLowerCase() === customerName.toLowerCase()
    );

    if (existing) {
      customerId = Number(existing.id);
    } else {
      const created = await post(`${root}/customers`, {
        customer_name: customerName,
      });
      customerId = Number(created.customer_id);
    }
  }

  const invoice = await post(`${root}/invoices`, {
    customer_id: customerId,
    gst_type: form.gstType || 'INTRA_STATE',
    notes: form.notes || null,
    items: [{
      product_id: Number(form.productId),
      quantity: Number(form.quantity),
      gst_rate: Number(form.gstRate ?? 18),
    }],
  });

  const methodMap = {
    Cash: 'CASH',
    UPI: 'UPI',
    Card: 'CARD',
    'Bank transfer': 'BANK_TRANSFER',
  };
  const paymentMethod = methodMap[form.method] ?? 'UPI';

  await post(`${root}/invoices/${invoice.invoice_id}/payments`, {
    payment_method: paymentMethod,
    amount: Number(invoice.total_amount),
  });

  return invoice;
}

async function getFinancialSummary(startDate, endDate) {
  return get(`${base()}/reports/financial-summary`, {
    start_date: startDate,
    end_date: endDate,
  });
}

export async function getDashboard() {
  if (config.useMocks) {
    await delay();
    return mock.dashboard();
  }

  const today = new Date().toISOString().slice(0, 10);
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const root = base();

  const [summary, inventory, products, stock] = await Promise.all([
    getFinancialSummary(yearStart, today),
    get(`${root}/analytics/inventory`),
    get(`${root}/products`),
    get(`${root}/stock`),
  ]);

  const revenue = Number(summary.sales?.net_sales ?? 0);
  const expenses = Number(summary.expenses?.total ?? 0);
  const profit = Number(summary.estimated_profit ?? 0);

  const stockByProduct = new Map(
    (stock.stock ?? []).map(s => [Number(s.product_id), s])
  );

  const stockRows = (products.products ?? []).map(p => {
    const s = stockByProduct.get(Number(p.id));
    return {
      name: p.product_name,
      stock: Number(s?.quantity ?? 0),
      reorderLevel: Number(s?.reorder_level ?? 0),
    };
  });

  const currentDate = new Date();
  const monthlyRanges = [];

  for (let month = 0; month <= currentDate.getMonth(); month++) {
    const start = new Date(currentDate.getFullYear(), month, 1);
    const lastDay = new Date(currentDate.getFullYear(), month + 1, 0);
    const end = month === currentDate.getMonth() ? currentDate : lastDay;

    monthlyRanges.push({
      month: start.toLocaleString('en', { month: 'short' }),
      start: isoDate(start),
      end: isoDate(end),
    });
  }

  const series = await Promise.all(monthlyRanges.map(async range => {
    const monthly = await getFinancialSummary(range.start, range.end);
    return {
      month: range.month,
      revenue: Number(monthly.sales?.net_sales ?? 0),
      expenses: Number(monthly.expenses?.total ?? 0),
    };
  }));

  const inventoryValue = (products.products ?? []).reduce((total, p) => {
    const quantity = Number(stockByProduct.get(Number(p.id))?.quantity ?? 0);
    return total + quantity * Number(p.cost_price ?? 0);
  }, 0);

  return {
    kpis: {
      revenue,
      expenses,
      profit,
      margin: revenue > 0 ? (profit / revenue) * 100 : 0,
      inventoryValue,
      lowStockCount: Number(inventory.summary?.low_stock_products ?? 0),
    },
    series,
    expenseByCategory: (summary.expenses?.by_category ?? []).map(c => ({
      category: c.category,
      amount: Number(c.total_amount),
    })),
    stock: stockRows,
  };
}

const isoDate = date => date.toISOString().slice(0, 10);

export async function getReports(period = 'monthly') {
  if (config.useMocks) {
    await delay();
    return mock.reports(period);
  }

  const now = new Date();
  const ranges = [];

  if (period === 'daily') {
    for (let i = 6; i >= 0; i--) {
      const day = new Date(now);
      day.setDate(now.getDate() - i);
      const date = isoDate(day);
      ranges.push({ label: date, start: date, end: date });
    }
  } else if (period === 'weekly') {
    for (let i = 3; i >= 0; i--) {
      const end = new Date(now);
      end.setDate(now.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      ranges.push({
        label: `Week of ${isoDate(start)}`,
        start: isoDate(start),
        end: isoDate(end),
      });
    }
  } else {
    for (let month = 0; month <= now.getMonth(); month++) {
      const start = new Date(now.getFullYear(), month, 1);
      const end = new Date(now.getFullYear(), month + 1, 0);
      ranges.push({
        label: start.toLocaleString('en', { month: 'short', year: 'numeric' }),
        start: isoDate(start),
        end: isoDate(end),
      });
    }
  }

  const rows = await Promise.all(ranges.map(async range => {
    const s = await getFinancialSummary(range.start, range.end);
    return {
      period: range.label,
      revenue: Number(s.sales?.net_sales ?? 0),
      expenses: Number(s.expenses?.total ?? 0),
      profit: Number(s.estimated_profit ?? 0),
      orders: Number(s.sales?.invoice_count ?? 0),
    };
  }));

  const totals = rows.reduce((total, row) => ({
    revenue: total.revenue + row.revenue,
    expenses: total.expenses + row.expenses,
    profit: total.profit + row.profit,
    orders: total.orders + row.orders,
  }), {
    revenue: 0,
    expenses: 0,
    profit: 0,
    orders: 0,
  });

  return [
    ...rows,
    { period: 'Overall Total', ...totals },
  ];
}

export async function getPredictions() {
  if (config.useMocks) {
    await delay();
    return mock.predictions;
  }

  const result = await get(`${base()}/analytics/forecast`);
  return (result.forecast?.forecast ?? []).map(item => ({
    date: item.date,
    expected: Number(item.predicted_revenue),
  }));
}

export async function getRecommendations() {
  if (config.useMocks) {
    await delay();
    return mock.recommendations;
  }
  return [];
}

export async function askAssistant(question) {
  if (config.useMocks) {
    await delay();
    return mock.assistantAnswer(question);
  }
  throw new Error('The PHP backend does not currently provide a business assistant endpoint.');
}

export async function getAttendance() {
  if (config.useMocks) {
    await delay();
    return mock.attendanceToday();
  }
  throw new Error('Attendance endpoints are not implemented in the PHP backend yet.');
}

export async function checkIn() {
  throw new Error('Attendance endpoints are not implemented in the PHP backend yet.');
}
