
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
  let parsed = data;

  if (typeof data === 'string') {
    const start = data.indexOf('{');
    const end = data.lastIndexOf('}');

    if (start === -1 || end === -1 || end < start) {
      throw new Error(
        'Server returned an invalid response. Check the backend logs.'
      );
    }

    try {
      parsed = JSON.parse(data.substring(start, end + 1));
    } catch {
      throw new Error(
        'Server returned invalid JSON. Check the backend logs.'
      );
    }
  }

  // Treat unsuccessful API payloads as errors instead of rendering missing data.
  if (parsed && typeof parsed === 'object' && parsed.success === false) {
    throw new Error(
      parsed.message || 'The server could not complete the request.'
    );
  }

  return parsed;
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

const reportParams = (filters = {}) => ({
  ...(filters.startDate ? { start_date: filters.startDate } : {}),
  ...(filters.endDate ? { end_date: filters.endDate } : {}),
});

const downloadReportCsv = async (path, filename, filters = {}) => {
  if (config.useMocks) {
    throw new Error('CSV export requires the backend API.');
  }

  const id = businessId();

  if (!id) {
    throw new Error('Business ID is missing.');
  }

  const response = await api.get(
    businessPath(id, path),
    {
      params: reportParams(filters),
      responseType: 'blob',
    }
  );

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
        mustChangePassword: Boolean(response.user?.must_change_password),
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

    // Fetch the actual membership created by the backend.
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
  async () => {
    const id = businessId();

    if (!id) {
      throw new Error(
        'No business is selected for this account. Please sign in again and select your business.'
      );
    }

    const data = await get(businessPath(id, 'dashboard'));

    if (!data?.kpis || typeof data.kpis !== 'object') {
      throw new Error(
        'The dashboard response is missing its business summary. Please refresh and try again.'
      );
    }

    if (
      !Array.isArray(data.series) ||
      !Array.isArray(data.expenseByCategory) ||
      !Array.isArray(data.stock)
    ) {
      throw new Error(
        'The dashboard response is incomplete. Please refresh and try again.'
      );
    }

    return data;
  }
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

export const recordInvoicePayment = (invoiceId, payment) => post(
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

export const getExpenses = () => run(
  () => mock.expenses,
  async () => unwrap(
    await get(businessPath(businessId(), 'expenses')),
    'expenses'
  ).map((expense) => ({
    id: expense.id,
    date: expense.expense_date,
    category: expense.category,
    note: expense.description,
    amount: Number(expense.amount),
  }))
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
      payment_method: 'CASH',
    }
  )
);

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
  post(businessPath(businessId(), 'attendance/mark'), {
    user_id: Number(record.userId),
    date: record.date,
    status: record.status,
    notes: record.notes?.trim() || null,
  });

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
      (
        sales -
        expenses -
        Number(data.cost_of_goods_sold ?? 0)
      )
    );

    return [{
      period: data.period?.start_date && data.period?.end_date
        ? `${data.period.start_date} ΓÇô ${data.period.end_date}`
        : period,
      revenue: sales,
      expenses,
      profit,
      orders: Number(data.sales?.invoice_count ?? 0),
    }];
  }
);

export const getExpenseReport = (filters = {}) => run(
  () => ({
    summary: { total: 0, expense_count: 0 },
    expenses: [],
    by_category: [],
    monthly_summary: [],
  }),
  () => get(
    businessPath(businessId(), 'reports/expenses'),
    reportParams(filters)
  )
);

export const getInventoryValuation = () => run(
  () => ({
    summary: {
      total_inventory_value: 0,
      total_retail_value: 0,
      product_count: 0,
      low_stock_count: 0,
    },
    products: [],
  }),
  () => get(
    businessPath(businessId(), 'reports/inventory-valuation')
  )
);

export const getProductPerformance = (filters = {}) => run(
  () => ({ products: [], count: 0 }),
  () => get(
    businessPath(businessId(), 'reports/product-performance'),
    reportParams(filters)
  )
);

// CSV exports.
export const exportSalesCsv = (filters = {}) =>
  downloadReportCsv(
    'reports/sales/export',
    'sales-report.csv',
    filters
  );

export const exportExpensesCsv = (filters = {}) =>
  downloadReportCsv(
    'reports/expenses/export',
    'expenses.csv',
    filters
  );

export const exportInventoryValuationCsv = () =>
  downloadReportCsv(
    'reports/inventory-valuation/export',
    'inventory-valuation.csv'
  );

export const exportProductPerformanceCsv = (filters = {}) =>
  downloadReportCsv(
    'reports/product-performance/export',
    'product-performance.csv',
    filters
  );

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

  const response = await api.post(
    businessPath(businessId(), 'assistant/query'),
    { question: cleanQuestion },
    { timeout: 60000 }
  );

  const data = normalizeResponse(response.data);
  const answer = data?.answer ?? data?.result?.answer;

  if (
    !data?.success ||
    typeof answer !== 'string' ||
    !answer.trim()
  ) {
    throw new Error(
      data?.message ||
      'The Business Assistant returned an invalid response.'
    );
  }

  return answer.trim();
};



// Employee management API (Owner-only access is enforced by the backend).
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

// PROPOSED endpoint. Owner only. Returns { temporary_password } once.
export const resetEmployeePassword = (id) =>
  post(
    businessPath(businessId(), `employees/${encodeURIComponent(id)}/reset-password`),
    {}
  );

// PROPOSED endpoint. Any signed-in user, for their own account.
export const changeMyPassword = (currentPassword, newPassword) =>
  post(endpoints.changePassword, {
    current_password: currentPassword,
    new_password: newPassword,
  });

export const updateEmployee = (id, employee) =>
  api.put(
    businessPath(
      businessId(),
      `employees/${encodeURIComponent(id)}`
    ),
    employee
  ).then((response) => normalizeResponse(response.data));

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
