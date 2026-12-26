
import { api, aiApi } from './client.js';
import { endpoints, businessPath } from './endpoints.js';
import { config } from '../config/env.js';
import * as mock from '../mocks/data.js';

const delay = (ms = 250) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const run = (mockFn, realFn) =>
  config.useMocks ? delay().then(mockFn) : realFn();

const businessId = () => {
  try {
    return JSON.parse(
      localStorage.getItem('sbp_user') || 'null'
    )?.businessId ?? null;
  } catch {
    return null;
  }
};

const normalizeResponse = (data) => {
  if (typeof data !== 'string') return data;

  const start = data.indexOf('{');
  const end = data.lastIndexOf('}');

  if (start === -1 || end === -1 || end < start) {
    throw new Error(
      'Server returned an invalid response. Check PHP backend logs.'
    );
  }

  try {
    return JSON.parse(data.substring(start, end + 1));
  } catch {
    throw new Error(
      'Server returned invalid JSON. Check PHP backend logs.'
    );
  }
};

const get = (path, params) =>
  api.get(path, { params }).then((response) =>
    normalizeResponse(response.data)
  );

const post = (path, body) =>
  api.post(path, body).then((response) =>
    normalizeResponse(response.data)
  );

const put = (path, body) =>
  api.put(path, body).then((response) =>
    normalizeResponse(response.data)
  );

const remove = (path) =>
  api.delete(path).then((response) =>
    normalizeResponse(response.data)
  );

const unwrap = (data, key) => data?.[key] ?? [];

const mapExpense = (expense) => ({
  id: expense.id,
  date: expense.expense_date,
  category: expense.category,
  note: expense.description,
  amount: Number(expense.amount),
  paymentMethod: expense.payment_method ?? 'CASH',
  reference: expense.reference ?? '',
  createdBy: expense.created_by ?? null,
  createdAt: expense.created_at ?? null,
});

const downloadCsv = async (path, filename) => {
  if (config.useMocks) {
    throw new Error('CSV export requires the backend API.');
  }

  const response = await api.get(path, {
    responseType: 'blob',
  });

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.URL.revokeObjectURL(url);
};

export const login = (email, password) => run(
  () => mock.mockLogin(email),
  async () => {
    const response = await post(endpoints.login, {
      email,
      password,
    });

    if (!response?.access_token || !response?.user) {
      throw new Error(
        'Login response is missing its access token or user.'
      );
    }

    const businessResponse = await api.get(
      endpoints.businesses,
      {
        headers: {
          Authorization: `Bearer ${response.access_token}`,
        },
      }
    );

    const businessData = normalizeResponse(businessResponse.data);
    const businesses = Array.isArray(businessData?.businesses)
      ? businessData.businesses
      : [];

    const business = businesses[0] ?? null;

    return {
      token: response.access_token,
      user: {
        ...response.user,
        role: business?.role
          ? String(business.role).trim().toLowerCase()
          : null,
        businessId: business?.id ?? null,
        businessName: business?.business_name ?? null,
        businessType: business?.business_type ?? null,
      },
    };
  }
);

export const register = (form) => run(
  () => mock.mockRegister(form),
  async () => {
    const response = await post(endpoints.register, form);

    if (!response?.access_token || !response?.user) {
      throw new Error(
        'Registration response is missing its access token or user.'
      );
    }

    return {
      token: response.access_token,
      user: {
        ...response.user,
        role: null,
        businessId: null,
        businessName: null,
        businessType: null,
      },
    };
  }
);

export const logout = () => run(
  () => ({ success: true }),
  () => post(endpoints.logout, {})
);

export const createBusiness = (form) => run(
  () => mock.mockCreateBusiness(form),
  async () => {
    const response = await post(endpoints.createBusiness, {
      business_name: form.name,
      business_type: form.type,
      currency: form.currency ?? 'INR',
    });

    const created = response?.business;

    if (!created?.id) {
      throw new Error(
        response?.message ?? 'Business creation failed.'
      );
    }

    const membershipResponse = await get(endpoints.businesses);

    const businesses = Array.isArray(membershipResponse?.businesses)
      ? membershipResponse.businesses
      : [];

    const membership = businesses.find(
      (item) => String(item.id) === String(created.id)
    );

    if (!membership) {
      throw new Error(
        'Business was created, but your user membership was not found.'
      );
    }

    const role = String(membership.role ?? '')
      .trim()
      .toLowerCase();

    if (role !== 'owner') {
      throw new Error(
        `Business membership returned role "${role || 'missing'}" instead of "owner".`
      );
    }

    return {
      id: membership.id,
      name: membership.business_name,
      type: membership.business_type,
      role,
    };
  }
);

export const getDashboard = () => run(
  () => mock.dashboard(),
  () => get(businessPath(businessId(), 'dashboard'))
);

export const getProducts = () => run(
  () => mock.products,
  async () => {
    const id = businessId();

    const [productData, stockData] = await Promise.all([
      get(businessPath(id, 'products')),
      get(businessPath(id, 'stock')),
    ]);

    const stocks = new Map(
      unwrap(stockData, 'stock').map((stock) => [
        String(stock.product_id),
        stock,
      ])
    );

    return unwrap(productData, 'products').map((product) => {
      const stock = stocks.get(String(product.id)) ?? {};

      return {
        id: product.id,
        name: product.product_name,
        sku: product.sku,
        category: product.category,
        stock: Number(stock.quantity ?? 0),
        reorderLevel: Number(stock.reorder_level ?? 0),
        unitCost: Number(product.cost_price ?? 0),
        price: Number(product.selling_price ?? 0),
      };
    });
  }
);

export const createProduct = (product) => run(
  () => mock.addProduct(product),
  async () => {
    const id = businessId();

    const created = await post(
      businessPath(id, 'products'),
      {
        product_name: product.name,
        sku: product.sku,
        category: product.category || null,
        cost_price: Number(product.unitCost || 0),
        selling_price: Number(product.price || 0),
        reorder_level: Number(product.reorderLevel || 0),
      }
    );

    if (Number(product.stock || 0) > 0) {
      await post(
        businessPath(id, 'stock/in'),
        {
          product_id: Number(created.product_id),
          quantity: Number(product.stock),
          reference: 'Opening stock',
        }
      );
    }

    return created;
  }
);

export const getInvoices = () => run(
  () => mock.invoices,
  async () => {
    const data = await get(businessPath(businessId(), 'invoices'));

    return unwrap(data, 'invoices').map((invoice) => ({
      id: invoice.id,
      number: invoice.invoice_number,
      customer: invoice.customer_name || (
        invoice.customer_id
          ? `Customer #${invoice.customer_id}`
          : 'Walk-in customer'
      ),
      date: invoice.invoice_date,
      dueDate: invoice.due_date,
      amount: Number(invoice.subtotal),
      total: Number(invoice.total_amount),
      paid: Number(invoice.amount_paid ?? 0),
      balance: Number(
        invoice.outstanding_amount ??
        Math.max(
          0,
          Number(invoice.total_amount) -
          Number(invoice.amount_paid ?? 0)
        )
      ),
      status: String(
        invoice.payment_status ?? invoice.status ?? 'UNPAID'
      ).toLowerCase(),
    }));
  }
);

export const recordInvoicePayment = (invoiceId, payment) =>
  post(
    businessPath(
      businessId(),
      `invoices/${encodeURIComponent(invoiceId)}/payments`
    ),
    {
      payment_method: payment.method,
      amount: Number(payment.amount),
      reference: payment.reference?.trim() || null,
    }
  );

export const getInvoicePayments = async (invoiceId) => {
  const data = await get(
    businessPath(
      businessId(),
      `invoices/${encodeURIComponent(invoiceId)}/payments`
    )
  );

  return {
    payments: unwrap(data, 'payments'),
    summary: data.summary ?? null,
  };
};

export const createInvoice = (form) => run(
  () => mock.addInvoice(form),
  () => post(
    businessPath(businessId(), 'invoices'),
    {
      gst_type: form.gstType,
      due_date: form.dueDate || null,
      items: [{
        product_id: Number(form.productId),
        quantity: Number(form.quantity),
        gst_rate: Number(form.gstRate),
      }],
    }
  )
);

// Expense management API.

export const getExpenses = (filters = {}) => run(
  () => ({
    expenses: mock.expenses,
    total: mock.expenses.length,
    page: 1,
    per_page: mock.expenses.length,
    total_pages: 1,
  }),
  async () => {
    const data = await get(
      businessPath(businessId(), 'expenses'),
      {
        search: filters.search || undefined,
        category: filters.category || undefined,
        start_date: filters.startDate || undefined,
        end_date: filters.endDate || undefined,
        page: filters.page || 1,
        per_page: filters.perPage || 10,
      }
    );

    return {
      expenses: unwrap(data, 'expenses').map(mapExpense),
      total: Number(data.total ?? 0),
      page: Number(data.page ?? 1),
      perPage: Number(data.per_page ?? 10),
      totalPages: Number(data.total_pages ?? 0),
    };
  }
);

export const createExpense = (expense) => run(
  () => mock.addExpense(expense),
  () => post(
    businessPath(businessId(), 'expenses'),
    {
      category: expense.category,
      description: expense.note?.trim() || expense.category,
      amount: Number(expense.amount),
      expense_date: expense.date,
      payment_method: expense.paymentMethod || 'CASH',
      reference: expense.reference?.trim() || null,
    }
  )
);

export const updateExpense = (expenseId, expense) =>
  put(
    businessPath(
      businessId(),
      `expenses/${encodeURIComponent(expenseId)}`
    ),
    {
      category: expense.category,
      description: expense.note?.trim() || expense.category,
      amount: Number(expense.amount),
      expense_date: expense.date,
      payment_method: expense.paymentMethod || 'CASH',
      reference: expense.reference?.trim() || null,
    }
  );

export const deleteExpense = (expenseId) =>
  remove(
    businessPath(
      businessId(),
      `expenses/${encodeURIComponent(expenseId)}`
    )
  );

// Attendance API.

export const getAttendance = (
  date = new Date().toISOString().slice(0, 10)
) => get(
  businessPath(businessId(), 'attendance'),
  { date }
);

export const checkIn = (
  date = new Date().toISOString().slice(0, 10)
) => post(
  businessPath(businessId(), 'attendance/check-in'),
  { date }
);

export const checkOut = (
  date = new Date().toISOString().slice(0, 10)
) => post(
  businessPath(businessId(), 'attendance/check-out'),
  { date }
);

export const markAttendance = (record) =>
  post(
    businessPath(businessId(), 'attendance/mark'),
    {
      user_id: Number(record.userId),
      date: record.date,
      status: record.status,
      notes: record.notes?.trim() || null,
    }
  );

// Financial summary report.

export const getReports = (period) => run(
  () => mock.reports(period),
  async () => {
    const data = await get(
      businessPath(businessId(), 'reports/financial-summary')
    );

    const sales = Number(data.sales?.net_sales ?? 0);
    const expenses = Number(data.expenses?.total ?? 0);
    const profit = Number(
      data.estimated_profit ??
      (sales - expenses - Number(data.cost_of_goods_sold ?? 0))
    );

    return [{
      period: data.period?.start_date && data.period?.end_date
        ? `${data.period.start_date} – ${data.period.end_date}`
        : period,
      revenue: sales,
      expenses,
      profit,
      orders: Number(data.sales?.invoice_count ?? 0),
    }];
  }
);

// Detailed expense report, including category and monthly summaries.

export const getExpenseReport = (filters = {}) =>
  get(
    businessPath(businessId(), 'reports/expenses'),
    {
      start_date: filters.startDate || undefined,
      end_date: filters.endDate || undefined,
    }
  );

// Current inventory valuation snapshot.

export const getInventoryValuation = async () =>
  get(
    businessPath(businessId(), 'reports/inventory-valuation')
  );

// Product performance report.

export const getProductPerformance = (filters = {}) =>
  get(
    businessPath(businessId(), 'reports/product-performance'),
    {
      start_date: filters.startDate || undefined,
      end_date: filters.endDate || undefined,
    }
  );

// CSV report exports.

export const exportSalesCsv = async (id = businessId()) => {
  if (!id) {
    throw new Error('Business ID is missing.');
  }

  await downloadCsv(
    businessPath(id, 'reports/sales/export'),
    'sales-report.csv'
  );
};

export const exportExpensesCsv = async (filters = {}) => {
  const id = businessId();

  if (!id) {
    throw new Error('Business ID is missing.');
  }

  const params = new URLSearchParams();

  if (filters.startDate) {
    params.set('start_date', filters.startDate);
  }

  if (filters.endDate) {
    params.set('end_date', filters.endDate);
  }

  const query = params.toString();
  const path = businessPath(id, 'reports/expenses/export');

  await downloadCsv(
    query ? `${path}?${query}` : path,
    'expenses-report.csv'
  );
};

export const exportInventoryValuationCsv = async () => {
  const id = businessId();

  if (!id) {
    throw new Error('Business ID is missing.');
  }

  await downloadCsv(
    businessPath(id, 'reports/inventory-valuation/export'),
    'inventory-valuation-report.csv'
  );
};

export const exportProductPerformanceCsv = async (filters = {}) => {
  const id = businessId();

  if (!id) {
    throw new Error('Business ID is missing.');
  }

  const params = new URLSearchParams();

  if (filters.startDate) {
    params.set('start_date', filters.startDate);
  }

  if (filters.endDate) {
    params.set('end_date', filters.endDate);
  }

  const query = params.toString();
  const path = businessPath(id, 'reports/product-performance/export');

  await downloadCsv(
    query ? `${path}?${query}` : path,
    'product-performance-report.csv'
  );
};

// AI and analytics services already used by other modules.

export const getPredictions = () => run(
  () => mock.predictions,
  async () => {
    const data = await get(
      businessPath(businessId(), 'analytics/forecast')
    );

    return (data.forecast?.forecast ?? []).map((item) => ({
      month: item.date,
      expected: item.predicted_revenue,
      low: item.predicted_revenue * 0.9,
      high: item.predicted_revenue * 1.1,
    }));
  }
);

export const getRecommendations = () => run(
  () => mock.recommendations,
  async () => {
    const [inventory, analytics] = await Promise.all([
      get(businessPath(businessId(), 'analytics/inventory')),
      get(businessPath(businessId(), 'analytics/products')),
    ]);

    const stockById = new Map(
      (inventory.inventory ?? []).map((product) => [
        String(product.product_id),
        product,
      ])
    );

    const products = (analytics.products ?? []).map((product) => {
      const stock = stockById.get(String(product.product_id)) ?? {};

      return {
        name: product.product_name,
        stock: Number(stock.current_stock ?? 0),
        reorder_level: Number(stock.reorder_level ?? 0),
        units_sold: Number(product.units_sold ?? 0),
      };
    });

    const response = await aiApi.post('/recommendations', {
      products,
    });

    return (response.data?.recommendations ?? []).map(
      (item) => item.message
    );
  }
);

export const getAnomalies = () => run(
  () => [],
  async () => {
    const data = await get(
      businessPath(businessId(), 'analytics/anomalies')
    );

    return {
      rows: unwrap(data, 'anomalies'),
      method: data?.method ?? null,
      note: data?.note ?? null,
    };
  }
);

export const askAssistant = async (question) => {
  if (config.useMocks) {
    throw new Error(
      'Business Assistant requires live API mode. Set VITE_USE_MOCKS=false.'
    );
  }

  const cleanQuestion = String(question ?? '').trim();

  if (cleanQuestion.length < 3 || cleanQuestion.length > 1000) {
    throw new Error(
      'Enter a question between 3 and 1000 characters.'
    );
  }

  const data = await post(
    businessPath(businessId(), 'assistant/query'),
    { question: cleanQuestion }
  );

  const answer = data?.answer ?? data?.result?.answer;

  if (!data?.success || typeof answer !== 'string' || !answer.trim()) {
    throw new Error(
      data?.message ||
      'The Business Assistant returned an invalid response.'
    );
  }

  return answer.trim();
};

// Employee management API.

export const getEmployees = async () => {
  const data = await get(
    businessPath(businessId(), 'employees')
  );

  return unwrap(data, 'employees');
};

export const createEmployee = (employee) =>
  post(
    businessPath(businessId(), 'employees'),
    employee
  );

export const updateEmployee = (id, employee) =>
  put(
    businessPath(
      businessId(),
      `employees/${encodeURIComponent(id)}`
    ),
    employee
  );

export const importEmployees = (employees) =>
  post(
    businessPath(businessId(), 'employees/import'),
    { employees }
  );

export const previewEmployeeXlsx = async (file) => {
  const form = new FormData();
  form.append('file', file);

  const response = await api.post(
    businessPath(businessId(), 'employees/preview-xlsx'),
    form
  );

  const data = normalizeResponse(response.data);
  return unwrap(data, 'employees');
};

// Product CSV/XLSX import API.

export const previewProductImport = async (file) => {
  const id = businessId();

  if (!id) {
    throw new Error(
      'Business ID is missing. Please sign in again.'
    );
  }

  const form = new FormData();
  form.append('file', file);

  const response = await api.post(
    businessPath(id, 'products/preview-import'),
    form
  );

  const data = normalizeResponse(response.data);

  if (data?.success === false) {
    throw new Error(
      data.message || 'Product import preview failed.'
    );
  }

  return unwrap(data, 'rows');
};

export const importProducts = async (rows) => {
  const id = businessId();

  if (!id) {
    throw new Error(
      'Business ID is missing. Please sign in again.'
    );
  }

  const data = await post(
    businessPath(id, 'products/import'),
    { rows }
  );

  if (data?.success === false) {
    throw new Error(
      data.message || 'Product import failed.'
    );
  }

  return data;
};

