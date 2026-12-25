/**
 * Pochtalar: BTS, EMU, UNEX — viloyat bo'yicha filiallar.
 *
 * Manbalar (filiallar o'zgarsa, faqat src/data dagi fayllar yangilanadi):
 *  - BTS:  https://bts.uz/uz/nashi-ofisi
 *  - EMU:  https://emu.uz/uz/offices
 *  - UNEX: https://t.me/unex_lokatsiya va https://t.me/UNEX001/514 (rasmiy kanallari)
 *
 * Narx faqat BTS uchun taxminan ko'rsatiladi (config/bts.js); EMU va UNEX narxini pochtaning o'zi hisoblaydi.
 */
const bts = require('./bts');

const DATA = {
  BTS: require('../data/bts-branches.json').regions,
  EMU: require('../data/emu-branches.json').regions,
  UNEX: require('../data/unex-branches.json').regions,
};

function publicData() {
  const btsRegions = bts.publicData().regions;
  const out = {};
  for (const [post, regions] of Object.entries(DATA)) {
    out[post] = {};
    for (const key of Object.keys(bts.ZONES)) {
      out[post][key] = {
        branchFee: post === 'BTS' ? btsRegions[key].branchFee : 0,
        homeFee: post === 'BTS' ? btsRegions[key].homeFee : 0,
        branches: (regions[key] || []).map((b) => ({ code: b.code, name: b.name, district: bts.normDistrict(b.district), address: b.address })),
      };
    }
  }
  // Tuman/shaharlar ro'yxati «uygacha» uchun hamma pochtada bir xil
  const districts = Object.fromEntries(Object.entries(btsRegions).map(([k, r]) => [k, r.districts]));
  return { posts: out, districts };
}

const findBranch = (post, regionKey, code) => (DATA[post]?.[regionKey] || []).find((b) => b.code === code) || null;

module.exports = { publicData, findBranch };
