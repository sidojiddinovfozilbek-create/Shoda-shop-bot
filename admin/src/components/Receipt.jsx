import { useEffect, useState } from 'react';
import { api, errorText, money } from '../api.js';
import Modal from './Modal.jsx';

/** Chek (rasm yoki PDF) parol bilan himoyalangan: oddiy havola emas, token bilan olinadi */
function useReceipt(order) {
  const [url, setUrl] = useState(null);
  const [pdf, setPdf] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    let made = null;
    setUrl(null);
    api.blob(`/orders/${order.id}/receipt`)
      .then((b) => {
        if (!alive) return;
        made = URL.createObjectURL(b);
        setPdf(b.type === 'application/pdf');
        setUrl(made);
      })
      .catch((e) => alive && setError(errorText(e)));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [order.id, order.receiptAt]);
  return { url, pdf, error };
}

export function ReceiptThumb({ order, onOpen }) {
  const { url, pdf } = useReceipt(order);
  return (
    <button type="button" className="receipt-thumb" aria-label={`#${order.id} chekini ochish`} onClick={onOpen}>
      {url && (pdf ? <b>PDF</b> : <img src={url} alt="" />)}
    </button>
  );
}

export function ReceiptModal({ order, onClose, onDone }) {
  const { url, pdf, error } = useReceipt(order);
  const [busy, setBusy] = useState(false);
  const decide = async (payment) => {
    if (payment === 'WAITING' && !confirm("Chek rad etilsinmi? Mijozga «to'lov topilmadi» degan xabar boradi.")) return;
    setBusy(true);
    try {
      await api.patch(`/orders/${order.id}/payment`, { payment });
      onDone();
    } catch (e) {
      alert(errorText(e));
      setBusy(false);
    }
  };
  const review = order.paymentStatus === 'REVIEW' && order.status !== 'CANCELLED';
  return (
    <Modal
      title={`#${order.id} cheki: ${money(order.total + order.cartFee)}`}
      onClose={onClose}
      footer={review && (
        <>
          <button className="btn danger" disabled={busy} onClick={() => decide('WAITING')}>Rad etish</button>
          <button className="btn approve" disabled={busy} onClick={() => decide('PAID')}>Tasdiqlash</button>
        </>
      )}
    >
      {review && <div>Tasdiqlashdan oldin pul kartaga tushganini bank ilovangizda tekshiring.</div>}
      {error && <div className="error">{error}</div>}
      {!url && !error && <p className="muted">Yuklanmoqda…</p>}
      {url && !pdf && <img className="receipt-full" src={url} alt="To'lov cheki" />}
      {url && pdf && (
        <>
          <a className="btn receipt-open" href={url} target="_blank" rel="noreferrer">PDF'ni alohida ochish</a>
          <iframe className="receipt-pdf" src={url} title="To'lov cheki" />
        </>
      )}
    </Modal>
  );
}
