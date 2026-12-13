/**
 * BTS yetkazib berish: filiallar va taxminiy narxlar.
 *
 * Manba:
 *  - Filiallar: https://bts.uz/uz/nashi-ofisi (src/data/bts-branches.json)
 *  - Narxlar: BTS «Tarif kartasi», 15.07.2025 dan amalda
 *    (2.1.1 — ofisdan ofisgacha, 1.3 — zonalar, 3.1 — kuryer «shahar»)
 *
 * Do'kon Toshkentda, shuning uchun zonalar Toshkentdan hisoblangan.
 * Narx 1 kg gacha bo'lgan jo'natma uchun (standart narx); og'irroq bo'lsa oshadi.
 * Narxlar o'zgarsa, faqat shu fayldagi raqamlarni almashtiring.
 */
const data = require('../data/bts-branches.json');

const TARIFF_DATE = '15.07.2025';

/** Viloyat -> zona (Toshkentdan) */
const ZONES = {
  toshkent_sh: 0,
  toshkent_v: 0,
  sirdaryo: 1,
  jizzax: 1,
  samarqand: 1,
  andijon: 1,
  namangan: 1,
  fargona: 1,
  buxoro: 2,
  navoiy: 2,
  qashqadaryo: 2,
  surxondaryo: 3,
  xorazm: 4,
  qoraqalpogiston: 5,
};

/** Ofisdan ofisgacha, 1 kg gacha (so'm) — zona bo'yicha */
const BRANCH_FEE = [24000, 28000, 30000, 33000, 35000, 38000];

/** Uygacha (kuryer, shahar ichida, 10 kg gacha) qo'shimcha narx */
const HOME_EXTRA = 30000;

const normDistrict = (s) =>
  String(s || '')
    .replace(/\s+/g, ' ')
    .replace(/\bshaxar\b|\bshahar\b/gi, 'shahri')
    .replace(/\btuman\b/gi, 'tumani')
    .replace(/\btumani tumani\b/gi, 'tumani')
    .trim();

/** Viloyat bo'yicha filiallar va tuman/shaharlar ro'yxati (Mini App uchun) */
function publicData() {
  const regions = {};
  for (const [key, list] of Object.entries(data.regions)) {
    const zone = ZONES[key] ?? 1;
    regions[key] = {
      zone,
      branchFee: BRANCH_FEE[zone],
      homeFee: BRANCH_FEE[zone] + HOME_EXTRA,
      districts: [...new Set(list.map((b) => normDistrict(b.district)).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
      branches: list.map((b) => ({ code: b.code, name: b.name, district: normDistrict(b.district), address: b.address })),
    };
  }
  return { tariffDate: TARIFF_DATE, homeExtra: HOME_EXTRA, regions };
}

const findBranch = (regionKey, code) => (data.regions[regionKey] || []).find((b) => b.code === code) || null;

/** Server tomonida yetkazish narxi (mijozdan kelgan narxga ishonilmaydi) */
function deliveryFee(regionKey, mode) {
  if (!(regionKey in ZONES)) return 0;
  const base = BRANCH_FEE[ZONES[regionKey]];
  return mode === 'HOME' ? base + HOME_EXTRA : base;
}

module.exports = { publicData, findBranch, deliveryFee, normDistrict, ZONES };
