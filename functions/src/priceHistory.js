const admin = require('firebase-admin');

const db = admin.firestore();

async function getPriceHistory(site, productId) {
  const docId = `${site}_${productId}`;

  try {
    const doc = await db.collection('priceHistory').doc(docId).get();
    if (!doc.exists) return null;

    const { points } = doc.data();
    if (!points || points.length === 0) return null;

    const prices = points.map(p => p.price);
    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);
    const average = prices.reduce((a, b) => a + b, 0) / prices.length;
    const current = prices[prices.length - 1];

    return {
      lowest,
      highest,
      average: parseFloat(average.toFixed(2)),
      dataPoints: points.length,
      isGoodDeal: current <= average * 0.95,
      isLowest: current <= lowest * 1.02,
      chart: points.slice(-30)
    };
  } catch (error) {
    console.error('Price history error:', error);
    return null;
  }
}

async function recordPrice(site, productId, price) {
  const docId = `${site}_${productId}`;

  await db.collection('priceHistory').doc(docId).set({
    points: admin.firestore.FieldValue.arrayUnion({
      price,
      timestamp: Date.now()
    }),
    lastSeen: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
}

module.exports = { getPriceHistory, recordPrice };
