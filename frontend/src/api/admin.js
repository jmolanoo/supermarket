import api from './axios';

export const getAdminDashboardRequest = () => api.get('/admin/dashboard');
export const getAdminOrdersRequest = () => api.get('/admin/orders');
export const markOrderDoneRequest = (orderId) => api.patch(`/admin/orders/${orderId}/done`);

export const getAdminInventoryRequest = () => api.get('/admin/inventory');
export const createProductRequest = (data) => api.post('/admin/inventory/products', data);
export const createVariantRequest = (data) => api.post('/admin/inventory/variants', data);
export const adjustStockRequest = (variantId, action, amount) =>
  api.patch(`/admin/inventory/variants/${variantId}/stock`, { action, amount });
export const updateVariantRequest = (variantId, data) =>
  api.put(`/admin/inventory/variants/${variantId}`, data);
export const updateVariantOfferRequest = (variantId, data) =>
  api.patch(`/admin/inventory/variants/${variantId}/offer`, data ?? {});
export const deleteVariantRequest = (variantId) =>
  api.delete(`/admin/inventory/variants/${variantId}`);

export const getAdminUsersRequest = () => api.get('/admin/users');
export const updateAdminUserRequest = (userId, data) =>
  api.put(`/admin/users/${userId}`, data);

export const getAdminSuppliersRequest = () => api.get('/admin/suppliers');
export const createSupplierRequest = (data) => api.post('/admin/suppliers', data);
export const updateSupplierRequest = (supplierId, data) =>
  api.put(`/admin/suppliers/${supplierId}`, data);
export const deleteSupplierRequest = (supplierId) =>
  api.delete(`/admin/suppliers/${supplierId}`);
export const assignSupplierProductsRequest = (supplierId, productIds) =>
  api.put(`/admin/suppliers/${supplierId}/products`, { productIds });
