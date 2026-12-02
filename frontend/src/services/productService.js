import api from './api';

export async function listProducts() {
  const { data } = await api.get('/products/');
  return data;
}

export async function getProduct(sku) {
  const { data } = await api.get(`/products/${encodeURIComponent(sku)}/`);
  return data;
}
