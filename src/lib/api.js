const TOKEN_KEY = 'jf_auth_token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function parseError(res) {
  try {
    const body = await res.json()
    return body.error || res.statusText
  } catch {
    return res.statusText || 'Request failed'
  }
}

export async function api(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(path, { ...options, headers })
  if (!res.ok) {
    throw new Error(await parseError(res))
  }
  if (res.status === 204) return null
  return res.json()
}

export const authApi = {
  register: (body) =>
    api('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) =>
    api('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => api('/api/auth/me'),
}

export const productsApi = {
  list: () => api('/api/products'),
}

export const cartApi = {
  get: () => api('/api/cart'),
  replace: (lines) =>
    api('/api/cart', { method: 'PUT', body: JSON.stringify({ lines }) }),
  clear: () => api('/api/cart', { method: 'DELETE' }),
}

export const ordersApi = {
  list: () => api('/api/orders'),
  get: (id) => api(`/api/orders/${id}`),
  create: (payload) =>
    api('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  advanceStatus: (id) =>
    api(`/api/orders/${id}/status`, { method: 'PATCH' }),
}