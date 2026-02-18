const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api';

export const api = {
  async request(path, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || 'Request failed');
    }
    return res.json();
  },

  requestOtp(payload) {
    return this.request('/auth/request-otp', { method: 'POST', body: JSON.stringify(payload) });
  },

  verifyOtp(payload) {
    return this.request('/auth/verify-otp', { method: 'POST', body: JSON.stringify(payload) });
  },
};

export const getApiBase = () => API_BASE;
