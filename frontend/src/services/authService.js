import api from './api';

/** POST /auth/login/ -> { user, token }. Throws the Axios error on 400/401. */
export async function login(username, password) {
  const { data } = await api.post('/auth/login/', { username, password });
  return data;
}

/** POST /auth/logout/ deletes the token on the server, so a copied token stops working. */
export async function logout() {
  await api.post('/auth/logout/');
}
