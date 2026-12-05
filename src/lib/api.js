export const API_URL = (import.meta.env.VITE_API_URL || 'https://fintrack-api.mibersduoanam.my.id').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data || {};
    this.offline = status === 0 || status === 502 || status === 503 || status === 504;
  }
}

export const OFFLINE_MESSAGE = 'Server FinTrack sedang offline. Coba lagi beberapa saat lagi.';

const RETRY_DELAYS = [3000, 6000, 10000, 15000, 20000];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let waking = false;

function setWaking(value) {
  if (waking === value) return;
  waking = value;
  window.dispatchEvent(new CustomEvent('ft:waking', { detail: value }));
}

export function isWaking() {
  return waking;
}

export function warmUp() {
  fetch(API_URL + '/ping', { cache: 'no-store' }).catch(() => {});
}

export function getToken() {
  return localStorage.getItem('token');
}

export function setSession(token, user) {
  localStorage.setItem('token', token);
  if (user?.name) localStorage.setItem('ft_username', user.name);
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('ft_username');
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = API_URL.includes('ngrok') ? { 'ngrok-skip-browser-warning': '1' } : {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  for (let attempt = 0; ; attempt++) {
    let networkError = false;
    try {
      res = await fetch(API_URL + path, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      networkError = true;
    }
    const gatewayDown = res && [502, 503, 504].includes(res.status);
    const canRetry = gatewayDown || (networkError && method === 'GET');
    if (!(networkError || gatewayDown) || !canRetry || attempt >= RETRY_DELAYS.length) {
      setWaking(false);
      if (networkError) throw new ApiError(OFFLINE_MESSAGE, 0);
      break;
    }
    setWaking(true);
    await sleep(RETRY_DELAYS[attempt]);
  }

  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};

  if (!isJson && !res.ok) throw new ApiError(OFFLINE_MESSAGE, res.status >= 500 ? res.status : 503);
  if (res.status === 401 && auth) {
    clearSession();
    window.dispatchEvent(new Event('ft:logout'));
  }
  if (!res.ok) throw new ApiError(data.error || 'Terjadi kesalahan. Coba lagi.', res.status, data);
  return data;
}
