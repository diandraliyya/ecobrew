// Kontrak API admin mengikuti ECOBREW_BLUEPRINT_TIM.md §5.5
import api from './client';

const data = (res) => res.data;

export const getAdminOverview = () => api.get('/api/v1/admin/overview').then(data);

export const getAdminUsers = (params) => api.get('/api/v1/admin/users', { params }).then(data);
export const getAdminUser = (id) => api.get(`/api/v1/admin/users/${id}`).then(data);

export const approveSeller = (id, review_checklist, review_notes = '') =>
  api.post(`/api/v1/admin/sellers/${id}/approve`, { review_checklist, review_notes }).then(data);
export const rejectSeller = (id, reason) =>
  api.post(`/api/v1/admin/sellers/${id}/reject`, { reason }).then(data);
export const getSellerVerificationDocumentUrl = (id) =>
  `${api.defaults.baseURL}/api/v1/admin/sellers/${id}/verification-document`;

// account_status: 'active' | 'disabled'
export const updateUserStatus = (id, account_status) =>
  api.patch(`/api/v1/admin/users/${id}/status`, { account_status }).then(data);

export const getAdminListings = (params) => api.get('/api/v1/admin/listings', { params }).then(data);
// BELUM ADA di blueprint (listing admin = read-only di MVP). Dipakai tombol
// "Nonaktifkan / Aktifkan Kembali" sesuai Figma; matikan lewat LISTING_MODERATION_ENABLED.
export const updateListingStatus = (id, status) =>
  api.patch(`/api/v1/admin/listings/${id}/status`, { status }).then(data);

export const logout = () => api.post('/logout');