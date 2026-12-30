import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import { EmptyState } from './components/ui/States.jsx';
import { GuestOnly, RequireAuth, RequireFeature } from './auth/guards.jsx';
import LoginPage from './features/auth/LoginPage.jsx';
import RegisterPage from './features/auth/RegisterPage.jsx';
import OnboardingPage from './features/onboarding/OnboardingPage.jsx';
import DashboardPage from './features/dashboard/DashboardPage.jsx';
import InventoryPage from './features/inventory/InventoryPage.jsx';
import BillingPage from './features/billing/BillingPage.jsx';
import ExpensesPage from './features/expenses/ExpensesPage.jsx';
import AttendancePage from './features/attendance/AttendancePage.jsx';
import EmployeesPage from './features/employees/EmployeesPage.jsx';
import AiPage from './features/ai/AiPage.jsx';
import ReportsPage from './features/reports/ReportsPage.jsx';
import ChangePasswordPage from './features/account/ChangePasswordPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/onboarding" element={<RequireAuth allowNoBusiness><OnboardingPage /></RequireAuth>} />

      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<RequireFeature feature="dashboard"><DashboardPage /></RequireFeature>} />
        <Route path="inventory" element={<RequireFeature feature="inventory"><InventoryPage /></RequireFeature>} />
        <Route path="billing" element={<RequireFeature feature="billing"><BillingPage /></RequireFeature>} />
        <Route path="expenses" element={<RequireFeature feature="expenses"><ExpensesPage /></RequireFeature>} />
        <Route path="attendance" element={<RequireFeature feature="attendance"><AttendancePage /></RequireFeature>} />
        <Route path="employees" element={<RequireFeature feature="employees"><EmployeesPage /></RequireFeature>} />
        <Route path="ai" element={<RequireFeature feature="ai"><AiPage /></RequireFeature>} />
        <Route path="reports" element={<RequireFeature feature="reports"><ReportsPage /></RequireFeature>} />
        <Route path="account/password" element={<ChangePasswordPage />} />
        <Route path="*" element={<EmptyState title="Page not found" body="Choose a section from the sidebar." />} />
      </Route>
    </Routes>
  );
}
