import { useEffect, useState } from 'react';
import { api, errorText } from '../api.js';
import { useAutoTranslate } from '../components/TriField.jsx';

const EMPTY = { slug: '', nameUz: '', nameRu: '', nameEn: '', sortOrder: '' };

/** O'zbekcha nomdan havola (slug) yasash: "Yangi yil kostyumlari" -> "yangi-yil-kostyumlari" */
const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[ʻʼ'`‘’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const GripIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" />
    <circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" />
    <circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
  </svg>
);

/** Tahrirlanayotgan qator: o'zbekcha nom yozilsa, ruscha va inglizcha o'zi to'ladi */
function EditRow({ edit, setEdit, count, onSave, onCancel, positions }) {
  const busy = useAutoTranslate({ uz: edit.nameUz, ru: edit.nameRu, en: edit.nameEn }, (patch) =>
    setEdit((x) => ({ ...x, ...(patch.ru != null ? { nameRu: patch.ru } : {}), ...(patch.en != null ? { nameEn: patch.en } : {}) })),
  );
  const f = (k) => ({ value: edit[k] ?? '', onChange: (e) => setEdit((x) => ({ ...x, [k]: e.target.value })) });
  return (
    <tr className="editing">
      <td />
      <td>
        <select {...f('sortOrder')} style={{ width: 80 }}>
          {positions.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </td>
      <td><input {...f('slug')} placeholder="avtomatik" /></td>
      <td><input {...f('nameUz')} placeholder="O'zbekcha nom" autoFocus /></td>
      <td><input className="auto" {...f('nameRu')} placeholder={busy ? 'tarjima…' : 'avtomatik'} /></td>
      <td><input className="auto" {...f('nameEn')} placeholder={busy ? 'tarjima…' : 'avtomatik'} /></td>
      <td>{count}</td>
      <td className="nowrap">
        <button className="btn primary" onClick={onSave}>Saqlash</button> <button className="btn" onClick={onCancel}>Bekor</button>
      </td>
    </tr>
  );
}

export default function Categories() {
  const [list, setList] = useState([]);
  const [edit, setEdit] = useState(null); // {id?, ...}
  const [error, setError] = useState('');
  const [dragId, setDragId] = useState(null);

  const load = () => api.get('/categories').then(setList).catch((e) => setError(errorText(e)));
  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!edit.nameUz.trim()) return setError("Nomi (o'zbekcha) kerak");
    const body = { ...edit, slug: edit.slug || slugify(edit.nameUz) };
    try {
      if (edit.id) await api.put(`/categories/${edit.id}`, body);
      else await api.post('/categories', body);
      setEdit(null);
      setError('');
      load();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const remove = async (c) => {
    if (!confirm(`«${c.nameUz}» kategoriyasini o'chirasizmi?`)) return;
    try {
      await api.del(`/categories/${c.id}`);
      load();
    } catch (e) {
      alert(errorText(e));
    }
  };

  // ---- Sudrab ko'chirish ----
  const onDragOver = (e, overId) => {
    e.preventDefault();
    if (dragId == null || dragId === overId) return;
    setList((l) => {
      const from = l.findIndex((x) => x.id === dragId);
      const to = l.findIndex((x) => x.id === overId);
      if (from < 0 || to < 0) return l;
      const next = [...l];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };
  const saveOrder = async () => {
    if (dragId == null) return;
    setDragId(null);
    try {
      setList(await api.put('/categories/order', { ids: list.map((x) => x.id) }));
    } catch (e) {
      setError(errorText(e));
      load();
    }
  };

  const positions = (extra) => Array.from({ length: list.length + extra }, (_, i) => i + 1);

  return (
    <div>
      <div className="page-head">
        <h1>Kategoriyalar</h1>
        <button className="btn primary" onClick={() => setEdit({ ...EMPTY, sortOrder: list.length + 1 })}>＋ Kategoriya qo'shish</button>
      </div>
      <p className="muted small" style={{ marginTop: -6 }}>
        Tartibni o'zgartirish uchun qatorni chapdagi nuqtalar belgisidan ushlab, kerakli joyga sudrab qo'ying. Nomni faqat o'zbekcha yozing — ruscha va inglizcha o'zi to'ladi.
      </p>
      {error && <div className="error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ width: 32 }} />
              <th>Tartib</th>
              <th>Slug (havola)</th>
              <th>O'zbekcha</th>
              <th>Ruscha</th>
              <th>Inglizcha</th>
              <th>Mahsulotlar</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {edit && !edit.id && (
              <EditRow edit={edit} setEdit={setEdit} count="" onSave={save} onCancel={() => setEdit(null)} positions={positions(1)} />
            )}
            {list.map((c, i) =>
              edit?.id === c.id ? (
                <EditRow key={c.id} edit={edit} setEdit={setEdit} count={c._count?.products} onSave={save} onCancel={() => setEdit(null)} positions={positions(0)} />
              ) : (
                <tr
                  key={c.id}
                  className={`drag-row ${dragId === c.id ? 'dragging' : ''}`}
                  draggable={!edit}
                  onDragStart={(e) => {
                    setDragId(c.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => onDragOver(e, c.id)}
                  onDrop={(e) => e.preventDefault()}
                  onDragEnd={saveOrder}
                >
                  <td className="drag-handle" title="Ushlab sudrang">
                    <GripIcon />
                  </td>
                  <td>{i + 1}</td>
                  <td className="muted">{c.slug}</td>
                  <td><b>{c.nameUz}</b></td>
                  <td>{c.nameRu}</td>
                  <td>{c.nameEn}</td>
                  <td>{c._count?.products}</td>
                  <td className="nowrap">
                    <button className="btn" onClick={() => setEdit({ ...c, sortOrder: i + 1 })}>Tahrirlash</button>{' '}
                    <button className="btn danger" onClick={() => remove(c)}>O'chirish</button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
