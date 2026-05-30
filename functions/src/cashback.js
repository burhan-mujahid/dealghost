const admin = require('firebase-admin');

const db = admin.firestore();

async function getCashback(merchant) {
  if (!merchant) return null;

  try {
    const doc = await db.collection('cashback').doc(merchant.toLowerCase()).get();
    if (!doc.exists) return null;

    const data = doc.data();

    const ageMs = Date.now() - data.updatedAt?.toMillis();
    if (ageMs > 7 * 24 * 60 * 60 * 1000) return null;

    return {
      network: data.network,
      rate: data.rate,
      url: data.affiliateUrl,
      description: `Earn ${data.rate} cashback through ${data.network}`
    };
  } catch (error) {
    console.error('Cashback lookup error:', error);
    return null;
  }
}

module.exports = { getCashback };
