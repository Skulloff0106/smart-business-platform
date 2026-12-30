// Frontend visibility only.
// The backend must enforce permissions on every protected API request.

export const NAV = [
  { feature: 'dashboard', label: 'Dashboard', to: '/dashboard' },
  { feature: 'inventory', label: 'Inventory', to: '/inventory' },
  { feature: 'billing', label: 'Billing', to: '/billing' },
  { feature: 'expenses', label: 'Expenses', to: '/expenses' },
  { feature: 'attendance', label: 'Attendance', to: '/attendance' },
  { feature: 'employees', label: 'Employees', to: '/employees' },
  { feature: 'ai', label: 'AI insights', to: '/ai' },
  { feature: 'reports', label: 'Reports', to: '/reports' },
];

const ALL = NAV.map((item) => item.feature);

const ROLE_FEATURES = {
  owner: ALL,

  manager: [
    'dashboard',
    'inventory',
    'billing',
    'expenses',
    'attendance',
    'reports',
  ],

  employee: [
    'inventory',
    'billing',
    'attendance',
  ],
};

// Where each role lands after sign-in. Employees cannot open the dashboard.
export const HOME_BY_ROLE = {
  owner: '/dashboard',
  manager: '/dashboard',
  employee: '/attendance',
};

export function homeFor(role) {
  const normalizedRole = String(role ?? '').trim().toLowerCase();
  return HOME_BY_ROLE[normalizedRole] ?? '/dashboard';
}

export function canAccess(role, feature) {
  const normalizedRole = String(role ?? '')
    .trim()
    .toLowerCase();

  return (ROLE_FEATURES[normalizedRole] ?? []).includes(feature);
}