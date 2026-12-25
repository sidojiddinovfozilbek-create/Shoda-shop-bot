import { useEffect, useMemo, useState } from 'react';
import { api, errorText, money } from '../api.js';
import Modal from '../components/Modal.jsx';
import MediaInput from '../components/MediaInput.jsx';
import TriField from '../components/TriField.jsx';

const EMPTY = {
  nameUz: '', nameRu: '', nameEn: '', code: '',
  descUz: '', descRu: '', descEn: '',
  countryUz: '', countryRu: '', countryEn: '',
  qualityUz: '', qualityRu: '', qualityEn: '',
  categoryId: '', priceRetail: '', priceWholesale: '', packSize: 6,
  salePriceRetail: '', salePriceWholesale: '', stock: '',
  colors: [], sizes: [], images: [], video: null, composition: [],
  inStock: true, isRecommended: false, isHero: false, seasonTag: '', sortOrder: 0,
};

/** Ikki tugma: «Mavjud» | «Tugagan». Kerakli holatni bir bosishda tanlanadi. */
function StockSwitch({ value, onChange }) {
  return (
    <div className="stock-switch">
      <button type="button" className={value ? 'on' : ''} onClick={() => onChange(true)}>
        Mavjud
      </button>
      <button type="button" className={!value ? 'off' : ''} onClick={() => onChange(false)}>
        Tugagan
      </button>
    </div>
  );
}

function ProductForm({ initial, categories, onClose, onSaved }) {
  const [p, setP] = useState(() => ({ ...EMPTY, ...initial, categoryId: initial.categoryId || categories[0]?.id || '' }));
  const [sizesText, setSizesText] = useState((initial.sizes || []).join(', '));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (patch) => setP((x) => ({ ...x, ...patch }));
  const f = (k) => ({ value: p[k] ?? '', onChange: (e) => set({ [k]: e.target.value }) });

  const setColor = (i, patch) => setP((x) => ({ ...x, colors: x.colors.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  const setComp = (i, patch) => setP((x) => ({ ...x, composition: x.composition.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  /** Uch tilli maydon: tri('name') -> nameUz / nameRu / nameEn */
  const cap = (k) => k[0].toUpperCase() + k.slice(1);
  const tri = (base, obj = p, setter = set) => ({
    value: { uz: obj[`${base}Uz`], ru: obj[`${base}Ru`], en: obj[`${base}En`] },
    onChange: (patch) => setter(Object.fromEntries(Object.entries(patch).map(([k, v]) => [base + cap(k), v]))),
  });

  const save = async () => {
    if (!p.nameUz.trim()) return setError("Nomi (o'zbekcha) kerak");
    if (!p.categoryId) return setError('Kategoriyani tanlang');
    if (!(Number(p.priceRetail) > 0) || !(Number(p.priceWholesale) > 0)) return setError('Dona va optom narxini kiriting');
    if (!p.images.length && !p.colors.some((c) => c.images?.length)) return setError('Kamida bitta rasm yuklang');
    setBusy(true);
    setError('');
    const body = {
      ...p,
      sizes: sizesText.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean),
      images: p.images.length ? p.images : p.colors.find((c) => c.images?.length)?.images || [],
    };
    try {
      if (p.id) await api.put(`/products/${p.id}`, body);
      else await api.post('/products', body);
      onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const wholesalePack = Number(p.priceWholesale || 0) * Number(p.packSize || 1);
  // Chegirma foizi asosiy va chegirma narxidan avtomatik hisoblanadi
  const pctOf = (base, sale) => {
    const b = Number(base) || 0;
    const v = Number(sale) || 0;
    return b > 0 && v > 0 && v < b ? Math.round(((b - v) / b) * 100) : 0;
  };
  const saleHint = (base, sale) => {
    if (!Number(sale)) return "Bo'sh — chegirma yo'q";
    const pct = pctOf(base, sale);
    return pct ? `Chegirma: −${pct}% (Mini App'da rasm ustida chiqadi)` : "Asosiy narxdan kam bo'lishi kerak";
  };

  return (
    <Modal
      wide
      title={p.id ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'}
      onClose={onClose}
      footer={
        <>
          {error && <span className="error">{error}</span>}
          <button className="btn" onClick={onClose}>Bekor qilish</button>
          <button className="btn primary" onClick={save} disabled={busy}>{busy ? 'Saqlanmoqda...' : 'Saqlash'}</button>
        </>
      }
    >
      <fieldset>
        <legend>Nomi va tavsifi</legend>
        <div className="small muted">Faqat o'zbekcha yozing — ruscha va inglizcha avtomatik to'ldiriladi (kerak bo'lsa tuzatishingiz mumkin).</div>
        <TriField label="Nomi *" {...tri('name')} />
        <label>
          Mahsulot kodi (ixtiyoriy)
          <input {...f('code')} maxLength={40} autoComplete="off" />
          <span className="hint">Telegram yoki Instagram postida yozilgan kod. Mijoz qidiruvga shu kodni yozsa, mahsulot chiqadi.</span>
        </label>
        <TriField label="Tavsif" multiline {...tri('desc')} />
      </fieldset>

      <fieldset>
        <legend>Kategoriya va narxlar</legend>
        <div className="grid4">
          <label>
            Kategoriya *
            <select value={p.categoryId} onChange={(e) => set({ categoryId: Number(e.target.value) })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.nameUz}</option>
              ))}
            </select>
          </label>
          <label>Dona narxi (so'm) *<input type="number" min="0" {...f('priceRetail')} /></label>
          <label>Optom narxi, 1 dona (so'm) *<input type="number" min="0" {...f('priceWholesale')} /></label>
          <label>
            Pachkada nechta dona
            <input type="number" min="1" {...f('packSize')} />
            <span className="hint">Pachka narxi: {money(wholesalePack)}</span>
          </label>
          <label>
            Chegirma narxi, dona (ixtiyoriy)
            <input type="number" min="0" {...f('salePriceRetail')} placeholder="chegirma yo'q" />
            <span className="hint" style={pctOf(p.priceRetail, p.salePriceRetail) ? { color: 'var(--accent)' } : undefined}>{saleHint(p.priceRetail, p.salePriceRetail)}</span>
          </label>
          <label>
            Chegirma narxi, optom 1 dona (ixtiyoriy)
            <input type="number" min="0" {...f('salePriceWholesale')} placeholder="chegirma yo'q" />
            <span className="hint" style={pctOf(p.priceWholesale, p.salePriceWholesale) ? { color: 'var(--accent)' } : undefined}>{saleHint(p.priceWholesale, p.salePriceWholesale)}</span>
          </label>
          <label>
            Mahsulot soni (ixtiyoriy)
            <input type="number" min="0" {...f('stock')} placeholder="kuzatilmaydi" />
            <span className="hint">5 tadan kam bo'lsa, Mini App'da «Oxirgi N ta qoldi» chiqadi</span>
          </label>
          <label>
            Mavsum belgisi (ixtiyoriy)
            <input list="season-tags" {...f('seasonTag')} placeholder="qish, yoz, yangi-yil" />
            <datalist id="season-tags">
              <option value="qish" />
              <option value="yoz" />
              <option value="yangi-yil" />
            </datalist>
          </label>
          <label>Tartib raqami (kichigi oldinda)<input type="number" {...f('sortOrder')} /></label>
        </div>
        <div className="field">
          Holati (tugagan mahsulot mijozlarga katalogda ko'rinmaydi)
          <StockSwitch value={p.inStock} onChange={(v) => set({ inStock: v })} />
        </div>
      </fieldset>

      <fieldset>
        <legend>Rasmlar va video</legend>
        <div className="field">
          Umumiy rasmlar (birinchisi — asosiy). Rasmni bossangiz, «Asosiy qilish» va «O'chirish» tugmalari chiqadi.
          <MediaInput multiple value={p.images} onChange={(v) => set({ images: v })} label="Rasm" />
        </div>
        <div className="field">
          Video (ixtiyoriy)
          <MediaInput value={p.video} onChange={(v) => set({ video: v })} accept="video/*" label="Video" />
        </div>
      </fieldset>

      <fieldset>
        <legend>Ranglar (ixtiyoriy). Har bir rangga o'z rasmlari</legend>
        {p.colors.map((c, i) => (
          <div className="color-row" key={i}>
            <input type="color" value={c.hex || '#cccccc'} onChange={(e) => setColor(i, { hex: e.target.value })} />
            <div style={{ flex: 1, display: 'grid', gap: 8 }}>
              <TriField compact placeholder="Rang nomi (o'zbekcha)" {...tri('name', c, (patch) => setColor(i, patch))} />
              <div>
                <MediaInput multiple value={c.images} onChange={(v) => setColor(i, { images: v })} label="Rang rasmi" />
              </div>
            </div>
            <button className="btn danger" onClick={() => set({ colors: p.colors.filter((_, j) => j !== i) })}>O'chirish</button>
          </div>
        ))}
        <button className="btn" onClick={() => set({ colors: [...p.colors, { nameUz: '', nameRu: '', nameEn: '', hex: '#111111', images: [] }] })}>＋ Rang qo'shish</button>
      </fieldset>

      <fieldset>
        <legend>O'lchamlar, davlat, sifat va tarkib</legend>
        <label>
          O'lchamlar (vergul bilan; bo'sh qoldirsangiz o'lcham so'ralmaydi)
          <input value={sizesText} onChange={(e) => setSizesText(e.target.value)} placeholder="M, L, XL, XXL" />
        </label>
        <div className="grid2">
          <TriField label="Ishlab chiqarilgan davlati" placeholder="masalan: Turkiya" {...tri('country')} />
          <TriField label="Sifati" placeholder="masalan: Yuqori sifatli paxta" {...tri('quality')} />
        </div>
        <div className="small muted">Bo'sh qoldirilsa, Mini App'da bu qatorlar umuman ko'rinmaydi.</div>
        <div className="small muted" style={{ margin: '8px 0 4px' }}>Tarkibi va xususiyatlari (har biri alohida qator)</div>
        {p.composition.map((c, i) => (
          <div className="row" key={i} style={{ marginBottom: 6 }}>
            <div style={{ flex: 1 }}>
              <TriField compact value={c} onChange={(patch) => setComp(i, patch)} />
            </div>
            <button className="btn danger" onClick={() => set({ composition: p.composition.filter((_, j) => j !== i) })}>O'chirish</button>
          </div>
        ))}
        <button className="btn" onClick={() => set({ composition: [...p.composition, { uz: '', ru: '', en: '' }] })}>＋ Qator qo'shish</button>
      </fieldset>

      {/* Bosh sahifa: tavsiya va asosiy rasm (Saqlash bosilganda kuchga kiradi) */}
      <div className="home-flags">
        <button type="button" className={`btn ${p.isRecommended ? 'flag-on' : ''}`} onClick={() => set({ isRecommended: !p.isRecommended })}>
          {p.isRecommended ? 'Tavsiyadan olib tashlash' : "Tavsiyaga qo'shish"}
        </button>
        <span className="small muted">Bosh sahifa uchun. «Saqlash» bosilganda kuchga kiradi</span>
        <button type="button" className={`btn ${p.isHero ? 'flag-on' : ''}`} onClick={() => set({ isHero: !p.isHero })}>
          {p.isHero ? 'Asosiydan olib tashlash' : 'Asosiy rasm qilib belgilash'}
        </button>
      </div>
    </Modal>
  );
}

export default function Products() {
  const [list, setList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [edit, setEdit] = useState(null);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    Promise.all([api.get('/products'), api.get('/categories')])
      .then(([p, c]) => {
        setList(p);
        setCategories(c);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
    // Mini App'da buyurtma berilsa, mahsulot soni shu yerda ham o'zi yangilanib tursin
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, []);

  const shown = useMemo(
    () => list.filter((p) => (!cat || p.categoryId === Number(cat)) && (!q || `${p.nameUz} ${p.nameRu} ${p.code}`.toLowerCase().includes(q.toLowerCase()))),
    [list, cat, q],
  );

  const setStock = async (p, inStock) => {
    if (p.inStock === inStock) return;
    setList((l) => l.map((x) => (x.id === p.id ? { ...x, inStock } : x)));
    await api.put(`/products/${p.id}`, { inStock }).catch((e) => alert(errorText(e)));
    load();
  };

  const remove = async (p) => {
    if (!confirm(`«${p.nameUz}» mahsulotini o'chirasizmi? Bu qaytarib bo'lmaydi.`)) return;
    await api.del(`/products/${p.id}`).catch((e) => alert(errorText(e)));
    load();
  };

  return (
    <div>
      <div className="page-head">
        <h1>Mahsulotlar</h1>
        <button className="btn primary" onClick={() => setEdit({})} disabled={!categories.length}>＋ Mahsulot qo'shish</button>
      </div>
      <div className="filters row">
        <select value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Barcha kategoriyalar</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.nameUz}</option>
          ))}
        </select>
        <input placeholder="Nomi yoki kodi bo'yicha qidirish" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted">{shown.length} ta</span>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Rasm</th>
              <th>Nomi</th>
              <th>Kategoriya</th>
              <th>Dona</th>
              <th>Optom (1 dona)</th>
              <th>Pachka</th>
              <th>Ranglar / o'lcham</th>
              <th>Holat</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id} className={p.inStock ? '' : 'faded'}>
                <td>{(p.images[0] || p.colors[0]?.images?.[0]) && <img className="thumb" src={p.images[0] || p.colors[0].images[0]} alt="" />}</td>
                <td>
                  <b>{p.nameUz}</b>
                  {p.code && <div className="small">Kodi: <b>{p.code}</b></div>}
                  <div className="muted small">ID {p.id} · {p.nameRu}</div>
                  {(p.isRecommended || p.isHero) && <div className="small" style={{ color: 'var(--st-NEW)' }}>{[p.isRecommended && 'Tavsiyada', p.isHero && 'Asosiy rasm'].filter(Boolean).join(' · ')}</div>}
                </td>
                <td>{p.category?.nameUz}</td>
                <td className="nowrap">
                  {money(p.priceRetail)}
                  {p.salePriceRetail && p.salePriceRetail < p.priceRetail ? <div className="small" style={{ color: 'var(--accent)' }}>Chegirma: {money(p.salePriceRetail)}</div> : null}
                </td>
                <td className="nowrap">
                  {money(p.priceWholesale)}
                </td>
                <td className="nowrap">
                  Pachkada {p.packSize} dona<div className="muted small">{money(p.priceWholesale * p.packSize)}</div>
                  {p.stock != null ? (
                    <div className="small" style={p.stock < 5 ? { color: 'var(--accent)' } : undefined}><b>Soni: {p.stock} ta</b></div>
                  ) : (
                    <div className="muted small">Soni: kiritilmagan</div>
                  )}
                </td>
                <td>
                  <div className="dots">
                    {p.colors.map((c, i) => (
                      <span key={i} className="dot" style={{ background: c.hex }} title={c.nameUz} />
                    ))}
                  </div>
                  <div className="muted small">{p.sizes.join(', ')}</div>
                </td>
                <td className="stock-cell">
                  <StockSwitch value={p.inStock} onChange={(v) => setStock(p, v)} />
                </td>
                <td className="nowrap">
                  <button className="btn" onClick={() => setEdit(p)}>Tahrirlash</button> <button className="btn danger" onClick={() => remove(p)}>O'chirish</button>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={9} className="empty">Mahsulot yo'q</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {edit && (
        <ProductForm
          initial={edit}
          categories={categories}
          onClose={() => setEdit(null)}
          onSaved={() => {
            setEdit(null);
            load();
          }}
        />
      )}
    </div>
  );
}
