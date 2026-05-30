const admin = require('firebase-admin');
const serviceAccount = require('./service-account.json');

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const cashbackRates = {
  amazon: { network: 'Rakuten', rate: '3%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37559' },
  walmart: { network: 'Rakuten', rate: '5%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37558' },
  ebay: { network: 'Rakuten', rate: '1%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37557' },
  nike: { network: 'Rakuten', rate: '8%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37556' },
  adidas: { network: 'Rakuten', rate: '5%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37555' },
  bestbuy: { network: 'TopCashback', rate: '2%', affiliateUrl: 'https://www.topcashback.com/ref/YOURID' },
};

async function seed() {
  for (const [merchant, data] of Object.entries(cashbackRates)) {
    await db.collection('cashback').doc(merchant).set({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log(`Seeded cashback for ${merchant}`);
  }
  process.exit(0);
}

seed();
