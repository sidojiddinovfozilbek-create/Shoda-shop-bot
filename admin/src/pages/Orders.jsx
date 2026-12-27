import { Fragment, useCallback, useEffect, useState } from 'react';
import { api, date, errorText, MODE, money, PAYMENT, STATUS, statusName } from '../api.js';
import { ReceiptModal, ReceiptThumb } from '../components/Receipt.jsx';
import { PrintIcon } from '../components/Icons.jsx';
import { printLabel } from '../label.js';

const REFRESH_MS = 15000;
const PAGE = 50;

const isPost = (o) => ['BTS', 'EMU', 'UNEX'].includes(o.delivery);
const driverText = (d) => [d?.name, d?.phone, d?.car, d?.place].filter(Boolean).join(', ');

/** «Viloyat / manzil» ustuni */
function Address({ o }) {
  if (o.delivery === 'PICKUP') return "Do'kondan olib ketadi";
  if (o.delivery === 'YANDEX') return <>Yandex: {o.address}</>;
  if (o.delivery === 'DRIVER') return <>Shofyor: {driverText(o.driver)}</>;
  if (o.btsMode === 'BRANCH') return <>{o.delivery} filiali: {o.region}{o.btsBranch ? <div>{o.btsBranch}</div> : null}</>;
  return <>{o.delivery} uygacha: {[o.region, o.city, o.address].filter(Boolean).join(', ')}</>;
}

export default function Orders() {
  const [data, setData] = useState({ orders: [], counts: {} });
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState(null);
  const [limit, setLimit] = useState(PAGE);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (status) params.set('status', status);
      if (mode) params.set('mode', mode);
      if (q.trim()) params.set('q', q.trim());
      params.set('take', String(limit));
      setData(await api.get(`/orders?${params}`));
      setUpdated(new Date());
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
  }, [status, mode, q, limit]);

  useEffect(() => {
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const changeStatus = async (o, next) => {
    if (next === o.status) return;
    if (!confirm(`#${o.id} holati: «${statusName(next, o.delivery)}». Mijozga botdan xabar boradi. Davom etasizmi?`)) return;
    try {
      await api.patch(`/orders/${o.id}/status`, { status: next });
      load();
    } catch (e) {
      alert(errorText(e));
    }
  };

  const print = async (o) => {
    try {
      const { sender } = await api.get('/settings');
      printLabel(o, sender);
    } catch (e) {
      alert(errorText(e));
    }
  };

  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);

  return (
    <div>
      <div className="page-head">
        <h1>Buyurtmalar</h1>
        <span className="muted">Har 15 soniyada yangilanadi{updated ? ` · ${updated.toLocaleTimeString('ru-RU')}` : ''}</span>
      </div>

      <div className="filters">
        <div className="chips">
          <button className={`st st-ALL ${!status ? 'active' : ''}`} onClick={() => setStatus('')}>Hammasi ({total})</button>
          {Object.keys(STATUS).map((s) => (
            <button key={s} className={`st st-${s} ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
              {STATUS[s]} ({data.counts[s] || 0})
            </button>
          ))}
        </div>
        <div className="row">
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="">Rejim: hammasi</option>
            <option value="dona">Dona</option>
            <option value="optom">Optom</option>
          </select>
          <input placeholder="Qidirish: ism, telefon, #raqam" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" onClick={load}>Yangilash</button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Sana</th>
              <th>Mijoz</th>
              <th>Telefon</th>
              <th className="items-col">Nimalar</th>
              <th>Jami</th>
              <th>To'lov</th>
              <th>Chek</th>
              <th>Rejim</th>
              <th>Viloyat / manzil</th>
              <th>Holat</th>
            </tr>
          </thead>
          <tbody>
            {data.orders.map((o) => (
              <Fragment key={o.id}>
                <tr className="clickable" onClick={() => setOpen(open === o.id ? null : o.id)}>
                  <td><b>#{o.id}</b></td>
                  <td className="nowrap">{date(o.createdAt)}</td>
                  <td>
                    {o.customerName}
                    {o.user?.username && <div className="muted small">@{o.user.username}</div>}
                    {o.shopName && <div className="muted small">Do'kon: {o.shopName}</div>}
                  </td>
                  <td className="nowrap"><a href={`tel:${o.phone.replace(/[^\d+]/g, '')}`} onClick={(e) => e.stopPropagation()}>{o.phone}</a></td>
                  <td className="small">
                    {o.items.map((it, i) => (
                      <div key={i} className="order-line">
                        {it.image ? <img src={it.image} alt="" className="order-thumb" /> : <span className="order-thumb" />}
                        <span>
                        {it.name.uz}
                        {it.color ? `, ${it.color.uz}` : ''}
                        {it.size ? `, ${it.size}` : ''} — {it.unit === 'pack' ? `${it.qty} pachka (${it.qty * it.packSize} dona)` : `${it.qty} dona`}
                        </span>
                      </div>
                    ))}
                  </td>
                  <td className="nowrap">
                    <b>{money(o.total + o.cartFee)}</b>
                    {o.cartFee > 0 && <div className="muted small">arava {money(o.cartFee)} bilan</div>}
                  </td>
                  <td className="nowrap">{o.paymentStatus ? <b className={`pay p-${o.paymentStatus}`}>{PAYMENT[o.paymentStatus]}</b> : <span className="muted">—</span>}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    {o.receiptAt ? <ReceiptThumb order={o} onOpen={() => setReceipt(o)} /> : <span className="muted">—</span>}
                  </td>
                  <td><span className={`pill ${o.mode}`}>{MODE[o.mode]}</span></td>
                  <td className="small">
                    <Address o={o} />
                  </td>
                  <td className="nowrap" onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="btn print-btn" title="Yorliqni chop etish" aria-label={`#${o.id} yorlig'ini chop etish`} onClick={() => print(o)}>
                      <PrintIcon />
                    </button>
                    <select className={`status-select s-${o.status}`} value={o.status} onChange={(e) => changeStatus(o, e.target.value)}>
                      {Object.keys(STATUS).map((k) => (
                        <option key={k} value={k}>{statusName(k, o.delivery)}</option>
                      ))}
                    </select>
                  </td>
                </tr>
                {open === o.id && (
                  <tr className="details">
                    <td colSpan={11}>
                      <div className="order-details">
                        <div className="items">
                          {o.items.map((it, i) => (
                            <div className="item" key={i}>
                              {it.image && <img src={it.image} alt="" />}
                              <div>
                                <b>{it.name.uz}</b>
                                <div className="muted small">{[it.color?.uz, it.size].filter(Boolean).join(' · ')}</div>
                                <div className="small">
                                  {it.unit === 'pack' ? `${it.qty} pachka × ${it.packSize} dona` : `${it.qty} dona`} × {money(it.unitPrice)} = <b>{money(it.lineTotal)}</b>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="small">
                          <div><b>Yetkazish:</b> {o.delivery === 'PICKUP' ? "Do'kondan olib ketish (Abu Sahiy E-11)" : o.delivery === 'YANDEX' ? 'Yandex (Toshkent shahri)' : o.delivery === 'DRIVER' ? 'Shofyor orqali' : `${o.delivery} — ${o.btsMode === 'HOME' ? 'uygacha yetkazish' : 'filialdan olib ketish'}`}</div>
                          {isPost(o) && o.btsMode === 'BRANCH' && <div><b>Filial:</b> {o.region}, {o.btsBranch}</div>}
                          {((isPost(o) && o.btsMode !== 'BRANCH') || o.delivery === 'YANDEX') && <div><b>Manzil:</b> {[o.region, o.city, o.address].filter(Boolean).join(', ')}</div>}
                          {o.delivery === 'DRIVER' && (
                            <>
                              <div><b>Shofyor:</b> {o.driver?.name}, <a href={`tel:${String(o.driver?.phone || '').replace(/[^\d+]/g, '')}`}>{o.driver?.phone}</a></div>
                              <div><b>Mashina:</b> {o.driver?.car}, {o.driver?.place}</div>
                              <div><b>Arava puli:</b> {o.cartFee ? money(o.cartFee) : 'kiritilmagan'}</div>
                            </>
                          )}
                          {o.comment && <div><b>Izoh:</b> {o.comment}</div>}
                          {o.orderBump && <div><b>Qo'shimcha taklif:</b> qo'shilgan</div>}
                          {o.delivery === 'BTS' && (
                            <div>
                              <b>BTS narxi (taxminan, 1 kg gacha):</b> {o.deliveryFee ? money(o.deliveryFee) : '—'} (mijoz pochtaning o'ziga to'laydi)
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {!data.orders.length && (
              <tr>
                <td colSpan={11} className="empty">Buyurtmalar yo'q</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {receipt && (
        <ReceiptModal
          order={receipt}
          onClose={() => setReceipt(null)}
          onDone={() => {
            setReceipt(null);
            load();
          }}
        />
      )}
      {data.orders.length >= limit && (
        <div style={{ textAlign: 'center', marginTop: 12 }}>
          <button className="btn" onClick={() => setLimit((l) => l + PAGE)}>Yana {PAGE} ta ko'rsatish</button>
        </div>
      )}
    </div>
  );
}
