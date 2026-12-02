import api from './api';

/** GET /orders/ -> only the orders of the user that owns the token. */
export async function listMyOrders() {
  const { data } = await api.get('/orders/');
  return data;
}
