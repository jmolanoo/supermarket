import api from './axios';

export const getCartRequest = () => api.get('/cart');
export const addToCartRequest = (variantId, quantity) =>
  api.post('/cart/items', { variantId, quantity });
export const updateCartItemQuantityRequest = (cartItemId, quantity) =>
  api.patch(`/cart/items/${cartItemId}`, { quantity });
export const removeCartItemsRequest = (selectedItems) =>
  api.post('/cart/items/remove', { selectedItems });
export const checkoutCartRequest = (selectedItems, address, paymentMethod) =>
  api.post('/cart/checkout', { selectedItems, address, paymentMethod });

export const getWompiConfigRequest = () => api.get('/payments/wompi/config');
export const initWompiCheckoutRequest = (selectedItems, address) =>
  api.post('/payments/wompi/checkout', { selectedItems, address });
export const getWompiTransactionStatusRequest = (transactionId) =>
  api.get(`/payments/wompi/transactions/${encodeURIComponent(transactionId)}`);
