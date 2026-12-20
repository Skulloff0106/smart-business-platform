
import { api, aiApi } from './client.js';
import { endpoints } from './endpoints.js';
import { config } from '../config/env.js';
import * as mock from '../mocks/data.js';

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

async function run(mockFn, realFn) {
  if (config.useMocks) {
    await delay();
    return mockFn();
  }
  return realFn();
}

function path(name) {
  const p = endpoints[name];
  if (!p) {
    throw new Error(
      `The "${name}" endpoint is not agreed yet (see docs/API_CONTRACT.md). Set VITE_USE_MOCKS=true to use demo data.`,
    );
  }
  return p;
}

const get = (name, params) => api.get(path(name), { params }).then((r) => r.data);
const post = (name, body) => api.post(path(name), body).then((r) => r.data);
const aiGet = (name) => aiApi.get(path(name)).then((r) => r.data);
const aiPost = (name, body) => aiApi.post(path(name), body).then((r) => r.data);

export const login = (email, password) =>
  run(
    () => mock.mockLogin(email),
    async () => {
      const response = await post('login', { email, password });
      const token = response.access_token;

      if (!token) {
        throw new Error('Login response did not contain an access token.');
      }

      const businessResponse = await api.get('/businesses', {
        headers: { Authorization: `Bearer ${token}` },
      });

      const businesses = businessResponse.data.businesses ?? [];
      const business = businesses[0];

      return {
        token,
        user: {
          id: response.user.id,
          name: response.user.name,
          email: response.user.email,
          role: business?.role
            ? String(business.role).toLowerCase()
            : null,
          businessId: business?.id ?? null,
          businessName: business?.business_name ?? null,
          businessType: business?.business_type ?? null,
        },
      };
    },
  );

export const register = (form) =>
  run(
    () => mock.mockRegister(form),
    async () => {
      await post('register', form);
      return login(form.email, form.password);
    },
  );

export const createBusiness = (form) =>
  run(
    () => mock.mockCreateBusiness(form),
    async () => {
      const response = await post('createBusiness', {
        business_name: form.name,
        business_type: form.type,
        currency: form.currency ?? 'INR',
      });

      const business = response.business;

      return {
        id: business.id,
        name: business.business_name,
        type: business.business_type,
        role: business.role,
      };
    },
  );

// Dashboard endpoint remains pending until confirmed in the API contract.
export const getDashboard = () =>
  run(
    () => mock.dashboard(),
    () => get('dashboard'),
  );

export const getProducts = () => run(() => mock.products, () => get('products'));
export const createProduct = (p) =>
  run(() => mock.addProduct(p), () => post('createProduct', p));

export const getInvoices = () => run(() => mock.invoices, () => get('invoices'));
export const createInvoice = (inv) =>
  run(() => mock.addInvoice(inv), () => post('createInvoice', inv));

export const getExpenses = () => run(() => mock.expenses, () => get('expenses'));
export const createExpense = (e) =>
  run(() => mock.addExpense(e), () => post('createExpense', e));

export const getAttendance = () =>
  run(() => mock.attendanceToday(), () => get('attendance'));

export const checkIn = (employeeId) =>
  run(() => mock.checkInEmployee(employeeId), () =>
    post('checkIn', { employeeId }),
  );

export const getReports = (period) =>
  run(() => mock.reports(period), () => get('reports', { period }));

export const getPredictions = () =>
  run(() => mock.predictions, () => aiGet('predictions'));

export const getRecommendations = () =>
  run(() => mock.recommendations, () => aiGet('recommendations'));

export const askAssistant = (question) =>
  run(() => mock.assistantAnswer(question), () =>
    aiPost('assistant', { question }),
  );

// Export sales report as CSV from the PHP backend.
export const exportSalesCsv = async (businessId) => {
  if (config.useMocks) {
    throw new Error('CSV export requires the backend API.');
  }

  if (!businessId) {
    throw new Error('Business ID is missing.');
  }

  const response = await api.get(
    `/businesses/${businessId}/reports/sales/export`,
    { responseType: 'blob' },
  );

  const url = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sales-report.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
