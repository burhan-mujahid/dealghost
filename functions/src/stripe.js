const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const admin = require('firebase-admin');

const db = admin.firestore();

async function createCheckoutSession(userId, userEmail) {
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'subscription',
    customer_email: userEmail,
    line_items: [{
      price: process.env.STRIPE_PRO_PRICE_ID,
      quantity: 1,
    }],
    success_url: 'https://dealghost.com/success?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: 'https://dealghost.com/pricing',
    metadata: { userId }
  });

  return session.url;
}

async function handleWebhook(req) {
  const sig = req.headers['stripe-signature'];
  const event = stripe.webhooks.constructEvent(
    req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET
  );

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = session.metadata.userId;

    await db.collection('users').doc(userId).set({
      plan: 'pro',
      stripeCustomerId: session.customer,
      upgradedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  if (event.type === 'customer.subscription.deleted') {
    const subscription = event.data.object;
    const customer = await stripe.customers.retrieve(subscription.customer);
    const users = await db.collection('users')
      .where('stripeCustomerId', '==', subscription.customer)
      .get();
    for (const doc of users.docs) {
      await doc.ref.update({ plan: 'free' });
    }
  }
}

module.exports = { createCheckoutSession, handleWebhook };
