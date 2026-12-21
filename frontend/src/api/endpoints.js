// API paths are business-scoped where required. Keep this list aligned with backend/public/index.php.
export const endpoints = {
  login: '/login',
  register: '/register',
  logout: '/logout',
  businesses: '/businesses',
  createBusiness: '/businesses',
};

export const businessPath = (businessId, resource = '') => {
  if (!businessId) throw new Error('Select or create a business before using this feature.');
  return `/businesses/${encodeURIComponent(businessId)}${resource ? `/${resource}` : ''}`;
};
