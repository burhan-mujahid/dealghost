const admin = require('firebase-admin');

const db = admin.firestore();

async function getCoupons(merchant) {
  if (!merchant) return [];

  try {
    const doc = await db.collection('coupons').doc(merchant.toLowerCase()).get();
    if (!doc.exists) return [];

    const data = doc.data();
    return data.codes || [];
  } catch (error) {
    console.error('Coupon lookup error:', error);
    return [];
  }
}

module.exports = { getCoupons };
