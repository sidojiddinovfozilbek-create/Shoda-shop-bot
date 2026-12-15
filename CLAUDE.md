# Shoda Shop — Telegram bot + Mini App + Admin Panel

Holat: **2026-12-14**. Mijozga ko'rsatish uchun to'liq ishlaydigan loyiha (hali sotilmagan).

## Foydalanuvchi bilan ishlash
- Foydalanuvchi **kod yozmaydi**, o'zbek tilida (lotin) gaplashadi. Javoblar sodda o'zbekcha, texnik atamasiz.
- Hamma ishni Claude o'zi qiladi (o'rnatish, yozish, ishga tushirish, sinash, deploy). Foydalanuvchidan faqat u qila oladigan narsalar
  so'raladi (hisobga kirish, maxfiy kalitni saytga qo'yish, to'lov) — qadam-baqadam.
- O'zgarishlarni birma-bir yuboradi; **faqat aytilgan narsani o'zgartirish**, boshqasiga tegmaslik.
- Har o'zgarishdan keyin: lokal sinov → commit → `git push` (o'zi deploy bo'ladi) → internetda tekshirish.

## Mijoz
Shoda Shop, Toshkent, Abu Sahiy savdo markazi, E-11 (Alfa Center 1-qator 11-do'kon). Ayollar pijamasi, pinuar, parfyum,
yangi yil kostyumlari. Asosan optom, dona ham. Yetkazish BTS orqali. Menejer: @shoda_shop1.
Kanallar: @shoda11Y (asosiy, 11.6K), @shoda_shop_uz, @shoda_shop_uz_parfume. Instagram: shoda.shop_.

## Arxitektura
| Qism | Papka | Texnologiya | Port (lokal) | Internetda |
|---|---|---|---|---|
| Backend + bot | `backend/` | Express 5, Telegraf, Prisma 6 | 4000 | https://shoda-shop-api.onrender.com (Render Free, `render.yaml`) |
| Mini App | `miniapp/` | Next.js 16 (App Router, TS), Zustand | 3000 | https://shoda-shop.vercel.app (Vercel, root `miniapp`) |
| Admin Panel | `admin/` | React + Vite | 5173 | https://shoda-shop-admin.vercel.app (Vercel, root `admin`, `admin/vercel.json`) |
| Baza | — | Neon PostgreSQL (eu-central-1) | — | — |

- Bot: @SHodaSHopBot. Serverda **webhook** (`/telegram/webhook`, `PUBLIC_URL`/`RENDER_EXTERNAL_URL` bo'lsa), lokalda polling.
- Mini App va Admin `/api/*` va `/uploads/*` ni backend'ga proksi qiladi (Next `rewrites`, `admin/vercel.json`).
- GitHub: `sidojiddinovfozilbek-create/Shoda-shop-bot` (private), `main` ga push → Render va Vercel o'zi deploy qiladi.
  Render build: `npm ci && npm run build` (= `prisma generate && prisma migrate deploy`).
- Papka tuzilmasi foydalanuvchi bergan shablon bo'yicha (backend: config/core/database/models/controllers/routes/
  middlewares/utils/locales; miniapp: app/components{ui,features,layout}/hooks/lib/locales/providers/store/styles).

## Ishga tushirish
- **Lokal:** `SHODA-SHOP_bot\Shoda Shop - ishga tushirish.bat` (Cloudflare tunnel + backend + miniapp `npm run prod` + admin).
  Oynalar nomi: `Shoda - backend`, `Shoda - miniapp`, `Shoda - admin`.
- **Lokal `backend/.env` da `BOT_ENABLED=false`** — yoqilsa, kompyuterdagi bot serverdagi webhook'ni buzadi.
- Maxfiy qiymatlar faqat `backend/.env` (lokal) va Render Environment'da. Kodda va GitHub'da yo'q.

## ⚠ Muhim ogohlantirishlar
- **Lokal va internetdagi versiya BIR XIL bazadan foydalanadi (Neon).** Lokalda qilingan har qanday yozuv (buyurtma,
  mahsulot o'zgarishi) darhol mijozlarga ko'rinadi. Sinov uchun:
  - imzolangan `initData` bilan sinov foydalanuvchisi `telegramId=999000111` ishlatiladi va **sinovdan keyin o'chiriladi**;
  - narx/chegirma/qoldiqni ko'rsatish uchun bazani emas, brauzerda `fetch` javobini vaqtincha o'zgartirish.
- `npm run seed` — katalogni qaytadan yozadi; mahsulot bo'lsa `--force` siz ishlamaydi. **Hech qachon --force bilan ishga tushirmang.**
- Windows'da `prisma migrate dev` dan oldin lokal backend'ni to'xtatish kerak (engine fayli band bo'ladi).
- Claude maxfiy kalit/parolni saytlarga (Render, Vercel, internetdagi Admin) **o'zi kiritmaydi** — foydalanuvchi qo'yadi.
- Kaptchani chetlab o'tish yo'q (BTS kalkulyatori kaptchali — narxlar rasmiy tarif kartasidan olingan).

## Qilingan ishlar
**Bot:** /start (til tanlash uz/ru/en), Dona/Optom `web_app` tugmalari, menyu tugmasi (har chat uchun yangilanadi),
telefon (`contact`), buyurtma qabul qilinganda va holat o'zgarganda mijozga xabar (uning tilida, BTS narxi bilan),
`ADMIN_CHAT_IDS` ga yangi buyurtma xabari, `/reset` (faqat adminlar: onboarding va tilni qayta tiklaydi).

**Mini App:**
- Onboarding (3 slayd, bir marta; `User.onboardingDone` yagona manba, localStorage/CloudStorage faqat kesh).
- Bosh sahifa: salom, mavzu tugmasi (qora-oq / pushti-oq doira), hikoyalar, asosiy rasm (Admin'da `isHero`),
  «Sizga tavsiya» (Admin'da `isRecommended`), «Manzilimiz» → ilova ichidagi xarita sahifasi (`/manzil`, Leaflet + OSM).
- Hikoyalar: gradientli doirachalar (mavzu ranglarida), har biri alohida; `Story.media` — bitta hikoyada bir nechta
  video/rasm, tepada faqat shu hikoyaning chiziqlari; tugasa keyingi hikoyaga o'tadi.
- Katalog: kategoriya chiplari, «Hammasi» — kategoriyalar navbatma-navbat; **qidiruv** (`lib/search.ts`: 3 til, nom/tavsif/
  rang/kategoriya, sinonimlar, mos kelish bo'yicha tartib); tugagan mahsulot ko'rinmaydi; Admin'dagi har o'zgarish ochiq ilovada ~5 s da ko'rinadi
  (`/api/catalog/version` — `utils/catalogVersion.js`, Admin yozganda oshadi; Mini App har 5 s so'raydi).
- Karta: yurakcha (sevimlilar, `store/favoritesStore.ts`, telefonda saqlanadi), chegirma belgisi «−N%», «Oxirgi N ta qoldi»
  (soni < 5), «+» narx yonida, mavsum yozuvi nom tagida. Sevimlilarim sahifasi (`/sevimlilar`, Profildan).
- Mahsulot oynasi (bottom sheet): galereya, rang→rasm, o'lcham, miqdor (dona/pachka), tarkib, ishlab chiqarilgan
  davlati va sifati (bo'sh bo'lsa ko'rinmaydi).
- Savatcha/buyurtma: BTS → «filialdan olib ketish» (viloyat → shu viloyat filiallari) yoki «uygacha» (viloyat, tuman,
  manzil); do'kondan olib ketish. BTS narxi alohida qatorda, jami bilan. Tugagan mahsulot bo'lsa —
  «Bu mahsulot hozircha mavjud emas — Admin bilan bog'laning» oynasi.
- Profil: avatar, telefon, Mening buyurtmalarim (katta, qalin), Dona/Optom, til, mavzu, menejer, Telegram kanal (@shoda11Y),
  Instagram, manzil. Buyurtma holatlari Admin'dagi ranglarda.
- Ikonkalar foydalanuvchi bergan (Pinterest) — `public/icons/*.png`, rangi mavzudan (`--primary`) CSS mask bilan.
- Emoji yo'q (faqat «🛍 Dona xarid» va «📦 Optom xarid» qoldirilgan).

**Admin Panel:** parol bilan kirish (15 daqiqada 10 urinish chegarasi). Buyurtmalar (rangli holatlar, filtr, qidiruv,
15 s yangilanish, «Yana 50 ta»), Mahsulotlar (CRUD, Mavjud/Tugagan, rasm bosilsa «Asosiy qilish»/«O'chirish»,
chegirma narxi dona/optom, mahsulot soni, tavsiya/asosiy rasm belgisi, davlat/sifat), Kategoriyalar (sudrab tartiblash,
takrorlanmaydigan tartib raqami), Hikoyalar (bir nechta video/rasm, mahsulot biriktirish).
**Avtomatik tarjima:** faqat o'zbekcha yoziladi — ruscha/inglizcha o'zi to'ladi (`utils/translate.js`, Google gtx, kalitsiz),
saqlashda server ham bo'sh joylarni tarjima qiladi.

**Server:** narxlar va chegirma serverda hisoblanadi; `initData` imzosi tekshiriladi (katalog so'rovlari bazaga yozmaydi);
ombor: Mini App'da buyurtma berilishi bilan kamayadi (yetmasa — qabul qilinmaydi), Bekor qilinsa qaytadi (`stockApplied`),
0 da «Tugagan», Admin sonini ko'paytirsa — o'zi «Mavjud»; Admin «Mahsulotlar» ro'yxati 15 s da yangilanadi;
Admin'da yuklangan fayllar **bazada** (`Upload` jadvali, Range bilan) — Render diski doimiy emas;
video javoblarida `CDN-Cache-Control: no-store` (Vercel bo'lakli javoblarni keshlab videoni buzardi).

**BTS:** `backend/src/data/bts-branches.json` (405 filial, bts.uz «Ofislarimiz»), `backend/src/config/bts.js`
(tarif karta 15.07.2025: zona Toshkentdan, 1 kg gacha filialgacha 24–38 ming, uygacha +30 000). Narx taxminiy.

## Muhim qarorlar (va sababi)
- **Render Free + Vercel Hobby** — foydalanuvchining pizza-bot loyihasi bilan bir xil sxema. Mijozga topshirishda pullik
  tariflar (Render Starter, Vercel Pro — Hobby notijorat uchun, Neon pullik) va **hisoblarni mijoz nomiga o'tkazish** tavsiya etilgan.
- Ngrok o'rniga **Cloudflare quick tunnel** (lokal) — ngrok «Visit Site» oraliq sahifasi tufayli.
- Bot **webhook** — Render Free uxlasa ham Telegram uyg'otadi.
- Yuklangan fayllar bazada — qo'shimcha hisob (Cloudinary/S3) talab qilmaslik uchun. Neon Free 0.5 GB chegarasi bor.
- Chegirma: **chegirma narxi** kiritiladi (foiz o'zi hisoblanadi). `Product.discountPercent` va `oldPrice*` ustunlari
  bazada qolgan, lekin ishlatilmaydi.
- `ADMIN_CHAT_IDS` da faqat foydalanuvchining o'z ID'si — Shoda1/Shoda2 ga xabar loyiha topshirilguncha yoqilmaydi.
- Mahsulot rasmlari/videolari foydalanuvchi so'rovi bilan do'konning o'z Telegram kanallaridan olingan.
  Optom narxi = dona narxi va pachka = 6 — **vaqtinchalik**; pinuarlar narxi namuna (30 000 / 25 000).

## Qolgan ishlar
- [ ] **Alfa Trade Center** koordinatalari (foydalanuvchidan Google Maps havolasi) → `miniapp/src/lib/locations.ts`.
- [ ] Abu Sahiy belgisini aniq joyga qo'yish (hozir umumiy koordinata).
- [ ] «Mahsulotlarimiz» klipi: yozuvlar «Katalogga o'tish» tugmasi ostida qolyapti va faqat o'zbekcha — qayta yasash/3 tilda.
- [ ] Hikoya nomi «Mahsulotlarimiz» doira tagida qisqarib qolyapti.
- [ ] «Mijozlar fikri» hikoyasi uchun kontent (Instagram highlight'dan — foydalanuvchi o'zi qo'yadi).
- [ ] Profildagi «Manzilimiz» hali Google Maps'ni ochadi (bosh sahifadagi esa ilova ichidagi xaritani).
- [ ] Bot xabarlaridagi emojilar (Mini App'dan olib tashlangan, botda qolgan) — so'ralsa.
- [ ] Haqiqiy optom narxlari va pachka o'lchamlari; uzuk va tatuirovka uchun sifatli rasmlar; uzuk narxi (dona/to'plam?).
- [ ] Mahsulot ko'paysa (yuzlab): katalogni sahifalab yuklash.
- [ ] Videolarni bazadan alohida fayl xotirasiga (R2/S3) ko'chirish.
- [ ] Topshirishda: adminlar uchun alohida login/parol, Shoda1/Shoda2 ID'larini `ADMIN_CHAT_IDS` ga, botni mijozga
      o'tkazish (BotFather), domen, pullik tariflar, hisoblarni mijoz nomiga ko'chirish.
- [ ] Vercel hisobida 2FA ni yoqish (foydalanuvchi o'zi).
- [ ] Bazadagi sinov buyurtmalari (#1, #3 — foydalanuvchining o'z sinovlari) mijozga ko'rsatishdan oldin o'chirilishi mumkin.

## Nima qayerda o'zgartiriladi
Mahsulot/kategoriya/hikoya/buyurtma — Admin Panel. Matnlar — `miniapp/src/locales/*.json`, `backend/src/locales/*.json`.
Ranglar/mavzular — `miniapp/src/styles/themes.css`. Do'kon sozlamalari (kanal, Instagram, menejer, xarita) — `.env` /
`render.yaml`. BTS narxlari — `backend/src/config/bts.js`. Do'kon manzillari — `miniapp/src/lib/locations.ts`.
