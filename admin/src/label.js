/**
 * Buyurtma yorlig'ini (stiker) chop etish.
 * O'lcham taxminiy: kichik yorliq printeri uchun. Boshqa qog'oz bo'lsa — faqat shu ikki sonni o'zgartirish kifoya (mm).
 */
const WIDTH = 58;
const HEIGHT = 60;

const POSTS = ['BTS', 'EMU', 'UNEX'];

/** Yorliqdagi sarlavha va manzil (yetkazish turiga qarab) */
export function labelData(o) {
  const post = POSTS.includes(o.delivery);
  if (post) {
    const branch = o.btsMode === 'BRANCH';
    return {
      title: `${o.delivery} pochta, ${branch ? 'filialdan olib ketish' : 'uygacha'}`,
      address: (branch ? [o.region, o.btsBranch] : [o.region, o.city, o.address]).filter(Boolean).join(', '),
    };
  }
  if (o.delivery === 'YANDEX') return { title: 'Yandex', address: [o.region, o.address].filter(Boolean).join(', ') };
  if (o.delivery === 'DRIVER') {
    const d = o.driver || {};
    return { title: 'Shofyor orqali', address: [d.place, d.name, d.phone, d.car].filter(Boolean).join(', ') };
  }
  return { title: "Do'kondan olib ketish", address: "Do'kondan olib ketadi" };
}

const CSS = `
  @page { size: ${WIDTH}mm ${HEIGHT}mm; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: ${WIDTH}mm; color: #000; background: #fff; font-family: Arial, sans-serif; line-height: 1.2; }
  .label { width: ${WIDTH}mm; height: ${HEIGHT - 0.5}mm; padding: 2.5mm 3mm; overflow: hidden; font-size: 10pt; }
  .label div { overflow-wrap: anywhere; }
  .head { font-size: .85em; font-weight: 700; padding-bottom: 1mm; margin-bottom: 1mm; border-bottom: .3mm solid #000; }
  .cap { font-size: .72em; margin-top: 1mm; }
  .big { font-size: 1.15em; font-weight: 700; }
  .from { margin-top: 1.5mm; padding-top: 1mm; border-top: .3mm solid #000; font-size: .8em; }
`;

export function printLabel(order, sender) {
  document.getElementById('label-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'label-frame';
  frame.title = 'Yorliq';
  frame.style.cssText = `position:fixed;left:-9999px;top:0;width:${WIDTH}mm;height:${HEIGHT}mm;border:0`;
  document.body.appendChild(frame);

  const doc = frame.contentDocument;
  doc.title = `Buyurtma ${order.id}`;
  const style = doc.createElement('style');
  style.textContent = CSS;
  doc.head.appendChild(style);

  const box = doc.createElement('div');
  box.className = 'label';
  doc.body.appendChild(box);
  // Matn textContent bilan qo'yiladi: mijoz yozgan belgilar sahifani buzmaydi
  const add = (cls, text) => {
    const el = doc.createElement('div');
    el.className = cls;
    el.textContent = text;
    box.appendChild(el);
  };
  const { title, address } = labelData(order);
  add('head', `№${order.id} · ${title}`);
  add('cap', 'Kimga:');
  add('big', order.customerName);
  add('cap', 'Telefon:');
  add('big', order.phone);
  add('cap', 'Manzil:');
  add('addr', address);
  add('from', ["Jo'natuvchi: " + sender.name, sender.phone].filter(Boolean).join(', '));

  // Uzun manzil ham bitta yorliqqa sig'sin
  for (let size = 10; size > 5 && box.scrollHeight > box.clientHeight; size -= 0.5) box.style.fontSize = `${size - 0.5}pt`;

  frame.contentWindow.focus();
  frame.contentWindow.print();
}
