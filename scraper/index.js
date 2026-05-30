const admin = require('firebase-admin');
const { scrapeRetailMeNot } = require('./sources/retailmenot');
const { scrapeCouponsDotCom } = require('./sources/couponsdotcom');
const { scrapeDealspotr } = require('./sources/dealspotr');

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const MERCHANTS = [
  'amazon', 'walmart', 'ebay', 'nike', 'adidas', 'bestbuy',
  'target', 'etsy', 'aliexpress', 'noon', 'asos', 'zara'
];

async function run() {
  console.log('Starting coupon scrape:', new Date().toISOString());

  const allCoupons = {};

  const [rmn, cpn, dsp] = await Promise.allSettled([
    scrapeRetailMeNot(MERCHANTS),
    scrapeCouponsDotCom(MERCHANTS),
    scrapeDealspotr(MERCHANTS)
  ]);

  const sources = [rmn, cpn, dsp].filter(r => r.status === 'fulfilled').map(r => r.value);

  for (const sourceData of sources) {
    for (const [merchant, coupons] of Object.entries(sourceData)) {
      if (!allCoupons[merchant]) allCoupons[merchant] = [];
      allCoupons[merchant].push(...coupons);
    }
  }

  for (const [merchant, coupons] of Object.entries(allCoupons)) {
    const unique = deduplicateCoupons(coupons);
    await db.collection('coupons').doc(merchant).set({
      codes: unique,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log(`Saved ${unique.length} coupons for ${merchant}`);
  }

  console.log('Scrape complete');
  process.exit(0);
}

function deduplicateCoupons(coupons) {
  const seen = new Set();
  return coupons.filter(c => {
    if (seen.has(c.code)) return false;
    seen.add(c.code);
    return true;
  });
}

run().catch(err => {
  console.error('Scraper failed:', err);
  process.exit(1);
});
