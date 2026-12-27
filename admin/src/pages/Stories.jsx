import { useEffect, useState } from 'react';
import { api, errorText } from '../api.js';
import Modal from '../components/Modal.jsx';
import MediaInput from '../components/MediaInput.jsx';
import TriField from '../components/TriField.jsx';

const EMPTY = { titleUz: '', titleRu: '', titleEn: '', media: [], cover: null, isNew: false, productId: null, sortOrder: 0 };

export default function Stories() {
  const [list, setList] = useState([]);
  const [edit, setEdit] = useState(null);
  const [error, setError] = useState('');
  const [products, setProducts] = useState([]);

  const load = () => api.get('/stories').then(setList).catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
    api.get('/products').then(setProducts).catch(() => {});
  }, []);
  const productName = (id) => products.find((x) => x.id === id)?.nameUz;

  const save = async () => {
    if (!edit.titleUz.trim()) return setError("Sarlavha (o'zbekcha) kerak");
    try {
      const body = { ...edit };
      if (edit.id) await api.put(`/stories/${edit.id}`, body);
      else await api.post('/stories', body);
      setEdit(null);
      setError('');
      load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const remove = async (s) => {
    if (!confirm(`«${s.titleUz}» hikoyasini o'chirasizmi?`)) return;
    await api.del(`/stories/${s.id}`).catch((e) => alert(errorText(e)));
    load();
  };

  const f = (k) => ({ value: edit?.[k] ?? '', onChange: (e) => setEdit({ ...edit, [k]: e.target.value }) });

  return (
    <div>
      <div className="page-head">
        <h1>Hikoyalar (Stories)</h1>
        <button className="btn primary" onClick={() => { setError(''); setEdit({ ...EMPTY, sortOrder: list.length }); }}>＋ Hikoya qo'shish</button>
      </div>
      {error && !edit && <div className="error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Muqova</th>
              <th>Sarlavha</th>
              <th>Videolar</th>
              <th>Mahsulot</th>
              <th>«Yangi»</th>
              <th>Tartib</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id}>
                <td>{s.cover ? <img className="thumb round" src={s.cover} alt="" /> : <span className="muted">—</span>}</td>
                <td>
                  <b>{s.titleUz}</b>
                  <div className="muted small">{s.titleRu} · {s.titleEn}</div>
                </td>
                <td>{s.media?.length ? `${s.media.length} ta` : <span className="muted">yo'q</span>}</td>
                <td className="small">{s.productId ? productName(s.productId) || `ID ${s.productId}` : <span className="muted">—</span>}</td>
                <td>{s.isNew ? 'Ha' : ''}</td>
                <td>{s.sortOrder}</td>
                <td className="nowrap">
                  <button className="btn" onClick={() => { setError(''); setEdit({ ...s, media: s.media?.length ? s.media : s.video ? [s.video] : [] }); }}>Tahrirlash</button> <button className="btn danger" onClick={() => remove(s)}>O'chirish</button>
                </td>
              </tr>
            ))}
            {!list.length && (
              <tr>
                <td colSpan={7} className="empty">Hikoyalar yo'q</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {edit && (
        <Modal
          title={edit.id ? 'Hikoyani tahrirlash' : 'Yangi hikoya'}
          onClose={() => setEdit(null)}
          footer={
            <>
              {error && <span className="error">{error}</span>}
              <button className="btn" onClick={() => setEdit(null)}>Bekor qilish</button>
              <button className="btn primary" onClick={save}>Saqlash</button>
            </>
          }
        >
          <TriField
            label="Sarlavha"
            value={{ uz: edit.titleUz, ru: edit.titleRu, en: edit.titleEn }}
            onChange={(patch) => setEdit((x) => ({ ...x, ...(patch.uz != null ? { titleUz: patch.uz } : {}), ...(patch.ru != null ? { titleRu: patch.ru } : {}), ...(patch.en != null ? { titleEn: patch.en } : {}) }))}
          />
          <div className="grid2">
            <div className="field">
              Videolar yoki rasmlar (bir nechta bo'lishi mumkin; birinchisidan boshlab ketma-ket ko'rsatiladi)
              <MediaInput multiple value={edit.media || []} onChange={(v) => setEdit((x) => ({ ...x, media: v }))} accept="video/*,image/*" label="Video / rasm" />
            </div>
            <div className="field">
              Muqova rasmi (doira ichida ko'rinadi; bo'sh qolsa, birinchi video yoki rasm o'zi chiqadi)
              <MediaInput value={edit.cover} onChange={(v) => setEdit({ ...edit, cover: v })} label="Rasm" />
            </div>
          </div>
          <label>
            Mahsulot (ixtiyoriy). Tanlansa, hikoya tagidagi tugma shu mahsulotni ochadi
            <select value={edit.productId || ''} onChange={(e) => setEdit({ ...edit, productId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">— Mahsulot tanlanmagan (tugma katalogni ochadi) —</option>
              {products.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nameUz}{x.inStock ? '' : ' (tugagan)'}
                </option>
              ))}
            </select>
          </label>
          <div className="row">
            <label className="check">
              <input type="checkbox" checked={edit.isNew} onChange={(e) => setEdit({ ...edit, isNew: e.target.checked })} /> «Yangi» belgisi (birinchi bo'lib chiqadi)
            </label>
            <label>Tartib raqami <input type="number" {...f('sortOrder')} style={{ width: 90 }} /></label>
          </div>
        </Modal>
      )}
    </div>
  );
}
