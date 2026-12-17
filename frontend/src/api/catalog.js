import api from './axios';

export const getHomeSectionsRequest = () => api.get('/catalog/home-sections');
export const getCategoriesRequest = () => api.get('/catalog/categories');
export const getCategoryProductsPageRequest = (categoryId, page = 0, size = 6) =>
  api.get(`/catalog/categories/${categoryId}/products`, { params: { page, size } });
export const getProductsPageRequest = (page = 0, size = 9) =>
  api.get('/catalog/products', { params: { page, size } });
export const getOffersPageRequest = (page = 0, size = 9) =>
  api.get('/catalog/offers', { params: { page, size } });
export const getProductDetailRequest = (id) => api.get(`/catalog/products/${id}`);
export const searchCatalogRequest = ({ q, categoria, precioMin }) =>
  api.get('/catalog/search', {
    params: {
      ...(q ? { q } : {}),
      ...(categoria ? { categoria } : {}),
      ...(precioMin !== undefined && precioMin !== null && precioMin !== '' ? { precioMin } : {}),
    },
  });
