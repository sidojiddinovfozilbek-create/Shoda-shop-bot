const TOKEN_KEY = 'shoda-admin-token';

export const auth = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const ERRORS = {
  WRONG_PASSWORD: "Parol noto'g'ri",
  TOO_MANY_ATTEMPTS: "Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring",
  UNAUTHORIZED: 'Qaytadan kiring',
  DUPLICATE: 'Bunday qiymat allaqachon bor (masalan, slug)',
  IN_USE: "O'chirib bo'lmaydi: bu kategoriyada mahsulotlar bor",
  NOT_FOUND: 'Topilmadi',
  NO_FILES: 'Fayl tanlanmadi yoki turi mos emas',
  NETWORK: 'Server bilan aloqa yo\'q. Backend ishga tushganini tekshiring.',
};
export const errorText = (e) => ERRORS[e?.message] || "Xatolik yuz berdi";

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = auth.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(`/api/admin${path}`, { method, headers, body: form || (body !== undefined ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error('NETWORK');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/login') {
    auth.clear();
    window.dispatchEvent(new Event('shoda-logout'));
  }
  if (!res.ok) throw new Error(data.error || 'SERVER_ERROR');
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  upload: (files) => {
    const form = new FormData();
    [...files].forEach((f) => form.append('files', f));
    return request('/upload', { method: 'POST', form });
  },
};

export const money = (n) => `${String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
export const date = (iso) => new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

export const STATUS = {
  NEW: 'Yangi',
  ACCEPTED: 'Qabul qilindi',
  SHIPPING: "Yo'lda",
  DELIVERED: 'Yetkazildi',
  CANCELLED: 'Bekor qilindi',
};
export const MODE = { dona: 'Dona', optom: 'Optom' };
