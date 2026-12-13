# Shoda Shop — Telegram bot + Mini App + Admin Panel

| Qism | Papka | Port |
|---|---|---|
| Backend (API + bot) | `backend/` | 4000 |
| Mini App (mijozlar) | `miniapp/` | 3000 |
| Admin Panel | `admin/` | 5173 |

## Internetda (doimiy)
| Qism | Manzil | Qayerda |
|---|---|---|
| Mini App | https://shoda-shop.vercel.app | Vercel (`miniapp/`) |
| Admin Panel | https://shoda-shop-admin.vercel.app | Vercel (`admin/`, `admin/vercel.json`) |
| Backend + bot | https://shoda-shop-api.onrender.com | Render (`render.yaml`, Free) |
| Baza | Neon PostgreSQL | — |

- GitHub'ga `main` ga yuklangan har bir o'zgarish Render va Vercel'da **o'zi qayta deploy** bo'ladi.
- Bot serverda **webhook** rejimida ishlaydi. Kompyuterdagi `backend/.env` da `BOT_ENABLED=false` —
  aks holda kompyuterdagi bot serverdagi bilan to'qnashadi.
- Admin Panelda yuklangan rasm/video **bazada** saqlanadi (`Upload` jadvali), server diski o'chsa ham yo'qolmaydi.
- Maxfiy qiymatlar (DATABASE_URL, DIRECT_URL, BOT_TOKEN, ADMIN_PASSWORD, ADMIN_CHAT_IDS) faqat Render
  sozlamalarida (Environment) turadi, kodda yo'q.
- Render Free: 15 daqiqa so'rov bo'lmasa uxlaydi, birinchi ochilish ~50 soniya kechikishi mumkin.

## Kompyuterda (sinash uchun)
`Shoda Shop - ishga tushirish.bat` faylini ikki marta bosing. Skript Cloudflare Tunnel'ni ochadi,
yangi manzilni `backend/.env` dagi `WEBAPP_URL` ga o'zi yozadi va hammasini ishga tushiradi.
To'xtatish: `Shoda Shop - to'xtatish.bat`.

## cloudflared o'rnatish (Windows)
Hisob ochish shart emas. Loyihada `tools/cloudflared/cloudflared.exe` allaqachon bor. Yangi kompyuterda:
1. https://github.com/cloudflare/cloudflared/releases/latest sahifasini oching.
2. `cloudflared-windows-amd64.exe` faylini yuklab oling.
3. Nomini `cloudflared.exe` ga o'zgartiring va `shoda-shop/tools/cloudflared/` papkasiga qo'ying.

## Qo'lda ishga tushirish (har biri alohida terminalda)
```
cd backend  && npm start
cd miniapp  && npm run prod
cd admin    && npm run dev
tools\cloudflared\cloudflared.exe tunnel --url http://localhost:3000
```
1. Tunnel oynasida `https://....trycloudflare.com` manzili chiqadi. Uni nusxalang.
2. `backend/.env` dagi `WEBAPP_URL=` qatoriga qo'ying.
3. Backend oynasida Ctrl+C bosing va `npm start` bilan qayta ishga tushiring (bot tugmalari yangi manzilga o'tadi).
4. Telegram'da botga `/start` yozing (eski xabarlardagi tugmalar eski manzilni ochadi).

Eslatma: bu manzil har ishga tushganda o'zgaradi.

## Sinash uchun /reset
`backend/.env` dagi `ADMIN_CHAT_IDS` ro'yxatidagi foydalanuvchi botga `/reset` yozsa,
o'zining onboarding va til tanlovi qayta tiklanadi. Boshqalar uchun bu buyruq ishlamaydi.
Diqqat: shu ro'yxatdagi ID'larga yangi buyurtmalar haqida ham xabar boradi.

## Nima qayerda o'zgartiriladi
| Nima | Qayerda |
|---|---|
| Mahsulotlar, narxlar, pachka, rasmlar, ranglar | Admin Panel → Mahsulotlar |
| Kategoriyalar | Admin Panel → Kategoriyalar |
| Hikoyalar (video) | Admin Panel → Hikoyalar |
| Buyurtma holati | Admin Panel → Buyurtmalar |
| Logotip | `miniapp/public/images/logo.jpg`, `admin/public/logo.jpg` |
| Bosh sahifadagi katta rasm | `miniapp/public/images/hero.jpg` |
| Onboarding rasmi | `miniapp/public/images/onboarding-1.jpg` |
| Mini App matnlari (3 til) | `miniapp/src/locales/{uz,ru,en}.json` |
| Bot matnlari (3 til) | `backend/src/locales/{uz,ru,en}.json` |
| Ranglar / mavzular | `miniapp/src/styles/themes.css` |
| Kanal, a'zolar soni, menejer, xarita, Order Bump | `backend/.env` |
| Admin paroli, bot tokeni, baza | `backend/.env` |
| "DEMO" belgisi | `miniapp/.env.local` → `NEXT_PUBLIC_SHOW_DEMO_BADGE=false` |
