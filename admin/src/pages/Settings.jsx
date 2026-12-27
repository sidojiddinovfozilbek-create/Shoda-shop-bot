import { useEffect, useRef, useState } from 'react';
import { api, errorText } from '../api.js';

const digits = (v) => String(v ?? '').replace(/\D/g, '');
const cardNumber = (v) => digits(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
const amount = (v) => digits(v).slice(0, 9).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Bitta karta: raqam, ism va o'zining «Saqlash» tugmasi */
function CardForm({ card, onSaved, onRemoved, removable }) {
  const [number, setNumber] = useState(cardNumber(card.number));
  const [holder, setHolder] = useState(card.holder || '');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const edit = (set) => (v) => {
    set(v);
    setSaved(false);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (digits(number).length !== 16) return setError("Karta raqami 16 ta raqamdan iborat bo'lishi kerak");
    if (!holder.trim()) return setError('Karta egasining ismini yozing');
    setBusy(true);
    try {
      const body = { number: digits(number), holder: holder.trim() };
      const res = card.id ? await api.put(`/cards/${card.id}`, body) : await api.post('/cards', body);
      setSaved(true);
      onSaved(res);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const remove = async () => {
    if (card.id && !confirm(`${number} kartasi o'chirilsinmi? Mijozlarga endi ko'rinmaydi.`)) return;
    try {
      if (card.id) await api.del(`/cards/${card.id}`);
      onRemoved();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <form className="set-form" onSubmit={submit}>
      <label>
        Karta raqami
        <input inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" value={number} onChange={(e) => edit(setNumber)(cardNumber(e.target.value))} />
      </label>
      <label>
        Karta egasining ismi
        <input autoComplete="off" placeholder="Ism Familiya" value={holder} onChange={(e) => edit(setHolder)(e.target.value)} />
      </label>
      {error && <div className="error">{error}</div>}
      <div className="row">
        <button className="btn primary" disabled={busy}>Saqlash</button>
        {removable && <button type="button" className="btn danger" onClick={remove}>O'chirish</button>}
        {saved && <span className="saved" role="status">Saqlandi</span>}
      </div>
    </form>
  );
}

function CartFee({ initial }) {
  const [value, setValue] = useState(initial == null ? '' : amount(initial));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.put('/settings', { cartFee: digits(value) });
      setSaved(true);
      setError('');
    } catch (err) {
      setError(errorText(err));
    }
  };
  return (
    <form className="set-form" onSubmit={submit}>
      <label>
        Summa (so'm)
        <input inputMode="numeric" autoComplete="off" value={value} onChange={(e) => { setValue(amount(e.target.value)); setSaved(false); }} />
      </label>
      {error && <div className="error">{error}</div>}
      <div className="row">
        <button className="btn primary">Saqlash</button>
        {saved && <span className="saved" role="status">Saqlandi</span>}
      </div>
    </form>
  );
}

/** Yorliqqa (stikerga) chiqadigan do'kon nomi va telefoni */
function SenderForm({ initial }) {
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      const { sender } = await api.put('/settings', { sender: { name, phone } });
      setName(sender.name);
      setPhone(sender.phone);
      setSaved(true);
      setError('');
    } catch (err) {
      setError(errorText(err));
    }
  };
  return (
    <form className="set-form" onSubmit={submit}>
      <label>
        Do'kon nomi
        <input autoComplete="off" maxLength={60} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
      </label>
      <label>
        Do'kon telefoni
        <input inputMode="tel" autoComplete="off" maxLength={60} placeholder="+998 __ ___ __ __" value={phone} onChange={(e) => { setPhone(e.target.value); setSaved(false); }} />
      </label>
      {error && <div className="error">{error}</div>}
      <div className="row">
        <button className="btn primary">Saqlash</button>
        {saved && <span className="saved" role="status">Saqlandi</span>}
      </div>
    </form>
  );
}

export default function Settings() {
  const [cards, setCards] = useState(null);
  const [cartFee, setCartFee] = useState(null);
  const [sender, setSender] = useState({ name: '', phone: '' });
  const [error, setError] = useState('');
  const key = useRef(0);
  const blank = () => ({ key: `new-${(key.current += 1)}` });

  useEffect(() => {
    api.get('/settings')
      .then((s) => {
        setCartFee(s.cartFee);
        if (s.sender) setSender(s.sender);
        // Karta bo'lmasa — bitta bo'sh joy doim ochiq turadi
        setCards(s.cards.length ? s.cards.map((c) => ({ ...c, key: `c-${c.id}` })) : [blank()]);
      })
      .catch((e) => setError(errorText(e)));
  }, []);

  return (
    <div>
      <div className="page-head">
        <h1>Sozlamalar</h1>
      </div>
      {error && <div className="error">{error}</div>}
      {!cards && !error && <p className="muted">Yuklanmoqda…</p>}
      {cards && (
        <div className="settings">
          <section className="card">
            <h2>To'lov kartalari</h2>
            <p className="muted">Mijoz shu kartalardan xohlaganiga to'laydi.</p>
            {cards.map((c) => (
              <CardForm
                key={c.key}
                card={c}
                removable={!!c.id || cards.length > 1}
                onSaved={(res) => setCards((l) => l.map((x) => (x.key === c.key ? { ...res, key: c.key } : x)))}
                onRemoved={() => setCards((l) => {
                  const rest = l.filter((x) => x.key !== c.key);
                  return rest.length ? rest : [blank()];
                })}
              />
            ))}
            <button className="btn wide-btn dashed" onClick={() => setCards((l) => [...l, blank()])}>+ Yana karta raqam qo'shish</button>
          </section>

          <section className="card">
            <h2>Arava puli</h2>
            <p className="muted">Optom mijoz shofyor orqali olsa, shu summa buyurtmaga o'zi qo'shiladi.</p>
            <CartFee initial={cartFee} />
          </section>

          <section className="card">
            <h2>Jo'natuvchi</h2>
            <p className="muted">Buyurtmalardagi printer tugmasi bosilganda yorliqqa shu nom va telefon chiqadi.</p>
            <SenderForm initial={sender} />
          </section>
        </div>
      )}
    </div>
  );
}
