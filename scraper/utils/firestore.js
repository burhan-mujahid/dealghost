const admin = require('firebase-admin');

function getFirestoreDB() {
  if (!admin.apps.length) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }
  return admin.firestore();
}

async function writeCoupons(merchant, coupons) {
  const db = getFirestoreDB();
  await db.collection('coupons').doc(merchant.toLowerCase()).set({
    codes: coupons,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
}

async function writeCashback(merchant, data) {
  const db = getFirestoreDB();
  await db.collection('cashback').doc(merchant.toLowerCase()).set({
    ...data,
    updatedAt: admin.firestore.FieldValue.serverTimestamp()
  });
}

module.exports = { writeCoupons, writeCashback };
