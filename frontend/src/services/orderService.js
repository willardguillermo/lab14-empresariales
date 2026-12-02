import api from './api';

/** GET /orders/ -> only the orders of the user that owns the token. */
export async function listMyOrders() {
  const { data } = await api.get('/orders/');
  return data;
}

/**
 * POST /orders/ with ONLY sku and quantity. The price is not sent: the server takes it from the
 * catalog, computes the total and takes the stock. 201 -> the order; 409 -> not enough stock.
 */
export async function createOrder(lines) {
  const items = lines.map(({ sku, quantity }) => ({ sku, quantity }));
  const { data } = await api.post('/orders/', { items });
  return data;
}
