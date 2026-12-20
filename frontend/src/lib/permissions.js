// Frontend visibility only. The backend must enforce these same rules on every request.
// Role-to-module matrix is a proposal and must be confirmed with Member 2.

export const NAV = [
  { feature: 'dashboard', label: 'Dashboard', to: '/dashboard' },
  { feature: 'inventory', label: 'Inventory', to: '/inventory' },
  { feature: 'billing', label: 'Billing', to: '/billing' },
  { feature: 'expenses', label: 'Expenses', to: '/expenses' },
  { feature: 'attendance', label: 'Attendance', to: '/attendance' },
  { feature: 'ai', label: 'AI insights', to: '/ai' },
  { feature: 'reports', label: 'Reports', to: '/reports' },
];

const ALL = NAV.map((n) => n.feature);

const ROLE_FEATURES = {
  owner: ALL,
  manager: ALL,
  employee: ['inventory', 'billing', 'attendance'],
};

export function canAccess(role, feature) {
  const normalizedRole = String(role ?? '').trim().toLowerCase();
  return (ROLE_FEATURES[normalizedRole] ?? []).includes(feature);
}
