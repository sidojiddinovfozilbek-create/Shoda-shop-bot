import { useEffect, useState } from 'react';
import { api, auth, errorText } from './api.js';
import Orders from './pages/Orders.jsx';
import Products from './pages/Products.jsx';
import Categories from './pages/Categories.jsx';
import Stories from './pages/Stories.jsx';
import Stats from './pages/Stats.jsx';
import Settings from './pages/Settings.jsx';
import { CategoriesIcon, EyeIcon, EyeOffIcon, OrdersIcon, ProductsIcon, SettingsIcon, StatsIcon, StoriesIcon } from './components/Icons.jsx';

const TABS = [
  { id: 'orders', label: 'Buyurtmalar', Icon: OrdersIcon, Comp: Orders },
  { id: 'products', label: 'Mahsulotlar', Icon: ProductsIcon, Comp: Products },
  { id: 'categories', label: 'Kategoriyalar', Icon: CategoriesIcon, Comp: Categories },
  { id: 'stories', label: 'Hikoyalar', Icon: StoriesIcon, Comp: Stories },
  { id: 'stats', label: 'Statistika', Icon: StatsIcon, Comp: Stats },
  { id: 'settings', label: 'Sozlamalar', Icon: SettingsIcon, Comp: Settings },
];

function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await api.post('/login', { password });
      auth.set(token);
      onLogin();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="login">
      <form className="login-card" onSubmit={submit}>
        <img src="/logo.jpg" alt="Shoda Shop" />
        <h1>Admin panel</h1>
        <div className="password-field">
          <input
            type={visible ? 'text' : 'password'}
            placeholder="Parol"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
          />
          <button
            type="button"
            aria-label={visible ? 'Parolni yashirish' : "Parolni ko'rsatish"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        <button className="btn primary" disabled={busy || !password}>Kirish</button>
      </form>
    </div>
  );
}

export default function App() {
  const [logged, setLogged] = useState(!!auth.get());
  const [tab, setTab] = useState(() => localStorage.getItem('shoda-admin-tab') || 'orders');

  useEffect(() => {
    const onLogout = () => setLogged(false);
    window.addEventListener('shoda-logout', onLogout);
    return () => window.removeEventListener('shoda-logout', onLogout);
  }, []);
  useEffect(() => localStorage.setItem('shoda-admin-tab', tab), [tab]);

  if (!logged) return <Login onLogin={() => setLogged(true)} />;
  const Current = (TABS.find((t) => t.id === tab) || TABS[0]).Comp;

  return (
    <div className="layout">
      <header className="topbar">
        <div className="brand">
          <img src="/logo.jpg" alt="" />
          <b>Shoda Shop</b>
          <span className="muted">admin</span>
        </div>
        <nav>
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
              <t.Icon />
              {t.label}
            </button>
          ))}
        </nav>
        <button
          className="btn ghost"
          onClick={() => {
            auth.clear();
            setLogged(false);
          }}
        >
          Chiqish
        </button>
      </header>
      <main>
        <Current />
      </main>
    </div>
  );
}
