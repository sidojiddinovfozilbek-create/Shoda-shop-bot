import { useEffect, useState } from 'react';
import { api, errorText, money } from '../api.js';

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const COLORS = ['#2a78d6', '#1baf7a', '#eda100', '#e87ba4', '#4a3aa7', '#e34948', '#008300', '#eb6834'];
const OTHER = '#8d8681';
const TOP = 10;
const REFRESH_MS = 30000;

const num = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const periodName = (p) => {
  const [y, m] = p.split('-');
  return m ? `${MONTHS[m - 1]} ${y}` : `${y}-yil`;
};

/** Foizlar yig'indisi doim aniq 100 bo'lsin */
function percents(values) {
  const sum = values.reduce((a, b) => a + b, 0);
  if (!sum) return values.map(() => 0);
  const exact = values.map((v) => (v / sum) * 100);
  const out = exact.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  exact.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => {
    if (left > 0) {
      out[i] += 1;
      left -= 1;
    }
  });
  return out;
}

function Pie({ cats }) {
  const total = cats.reduce((s, c) => s + c.sold, 0);
  const shown = cats.filter((c) => c.sold > 0);
  let angle = -Math.PI / 2;
  const at = (a, r) => `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`;
  return (
    <svg className="pie" viewBox="-150 -150 300 300" role="img" aria-label="Kategoriyalar ulushi (sonlari yonidagi ro'yxatda)">
      {shown.map((c) => {
        const from = angle;
        const to = from + (c.sold / total) * Math.PI * 2;
        angle = to;
        const mid = (from + to) / 2;
        return (
          <g key={c.id}>
            {shown.length === 1 ? (
              <circle r="115" fill={c.color} />
            ) : (
              <path d={`M0 0L${at(from, 115)}A115 115 0 ${to - from > Math.PI ? 1 : 0} 1 ${at(to, 115)}Z`} fill={c.color} stroke="#fff" strokeWidth="2" />
            )}
            <title>{`${c.name}: ${num(c.sold)} dona, ${c.percent}%`}</title>
            {c.percent >= 4 && (
              <text x={Math.cos(mid) * 133} y={Math.sin(mid) * 133} textAnchor="middle" dominantBaseline="central">{c.percent}%</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function Stats() {
  const [type, setType] = useState('month');
  const [period, setPeriod] = useState('');
  const [view, setView] = useState('products');
  const [full, setFull] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const load = () => api.get(`/stats?type=${type}&period=${period}`)
      .then((d) => {
        if (!alive) return;
        setData(d);
        setError('');
      })
      .catch((e) => alive && setError(errorText(e)));
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [type, period]);

  const pickType = (t) => {
    setType(t);
    setPeriod('');
  };

  // Rang kategoriyaga biriktirilgan: davr almashsa ham o'zgarmaydi
  const shares = percents((data?.categories || []).map((c) => c.sold));
  const cats = (data?.categories || [])
    .map((c, i) => ({ ...c, color: c.id ? COLORS[i] || OTHER : OTHER, percent: shares[i] }))
    .sort((a, b) => b.sold - a.sold);
  const products = data ? (full ? data.products : data.products.slice(0, TOP)) : [];
  const growth = data?.growth;

  return (
    <div>
      <div className="page-head">
        <h1>Statistika</h1>
      </div>

      <div className="stats-controls">
        <div className="switch">
          <button className={type === 'month' ? 'on' : ''} onClick={() => pickType('month')}>Oylik sarhisob</button>
          <button className={type === 'year' ? 'on' : ''} onClick={() => pickType('year')}>Yillik sarhisob</button>
        </div>
        {data && (
          <div className="chips">
            {data.periods.map((p) => (
              <button key={p} className={p === data.period ? 'active' : ''} onClick={() => setPeriod(p)}>{periodName(p)}</button>
            ))}
          </div>
        )}
      </div>

      {error && <div className="error">{error}</div>}
      {!data && !error && <p className="muted">Yuklanmoqda…</p>}

      {data && (
        <>
          <div className="tiles">
            <div className="card">
              Tushum
              <b>{money(data.revenue)}</b>
              <span className="muted small">
                {growth == null
                  ? "Oldingi davrda savdo bo'lmagan"
                  : `${data.type === 'year' ? "O'tgan yilga" : "O'tgan oyga"} nisbatan ${growth > 0 ? '+' : growth < 0 ? '−' : ''}${Math.abs(growth)}%`}
              </span>
            </div>
            <div className="card">
              Buyurtmalar
              <b>{num(data.orders)} ta</b>
              <span className="muted small">Bekor qilinganlari kirmaydi</span>
            </div>
            <div className="card">
              Sotilgan mahsulot
              <b>{num(data.pieces)} dona</b>
              <span className="muted small">Pachkalar donaga aylantirilgan</span>
            </div>
            <div className="card">
              Optom va dona
              {data.optomPercent == null ? (
                <b>—</b>
              ) : (
                <>
                  <div className="split-bar">
                    {data.optomPercent > 0 && <i style={{ flexGrow: data.optomPercent, background: '#111' }} />}
                    {data.optomPercent < 100 && <i style={{ flexGrow: 100 - data.optomPercent, background: '#b5aca6' }} />}
                  </div>
                  <span className="small">Optom {data.optomPercent}%, dona {100 - data.optomPercent}%</span>
                </>
              )}
            </div>
          </div>

          <div className="card">
            <div className="switch">
              <button className={view === 'products' ? 'on' : ''} onClick={() => setView('products')}>Mahsulotlar</button>
              <button className={view === 'categories' ? 'on' : ''} onClick={() => setView('categories')}>Kategoriyalar</button>
            </div>

            {!data.pieces && <p className="muted">Bu davrda hali sotuv yo'q.</p>}

            {view === 'products' && (
              <>
                <ol className="rank">
                  {products.map((p, i) => (
                    <li key={p.id}>
                      <b className="rank-n">{i + 1}</b>
                      {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span className="rank-img" />}
                      <span className="rank-name">{p.name}</span>
                      <b className="nowrap">{num(p.sold)} dona</b>
                    </li>
                  ))}
                </ol>
                {data.products.length > TOP && (
                  <button className="btn wide-btn" onClick={() => setFull((v) => !v)}>
                    {full ? "Faqat 10 tasini ko'rsatish" : `To'liq ko'rsatish (${data.products.length} ta)`}
                  </button>
                )}
              </>
            )}

            {view === 'categories' && (
              <div className="cat-stats">
                {data.pieces > 0 && <Pie cats={cats} />}
                <ol className="rank">
                  {cats.map((c) => (
                    <li key={c.id}>
                      <i className="swatch" style={{ background: c.color }} />
                      <span className="rank-name">{c.name}</span>
                      <span className="nowrap">{num(c.sold)} dona</span>
                      <b className="rank-pct">{c.percent}%</b>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
          <p className="muted small">
            Yangi {data.type === 'year' ? "yil boshlanganda ro'yxatga o'zi qo'shiladi, eski yillar" : "oy boshlanganda ro'yxatga o'zi qo'shiladi, eski oylar"} saqlanib qoladi.
            Karta buyurtmasi to'lov tasdiqlanganda, naqd buyurtma jo'natilganda hisobga kiradi. Tushumga arava va pochta puli kirmaydi.
          </p>
        </>
      )}
    </div>
  );
}
