const { onRequest } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const cors = require('cors')({ origin: true });

admin.initializeApp();

const { checkProductHandler } = require('./src/checkProduct');
exports.checkProduct = onRequest(
  { region: 'us-central1', memory: '512MiB', timeoutSeconds: 15 },
  (req, res) => {
    cors(req, res, () => {
      if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      checkProductHandler(req, res);
    });
  }
);

exports.getCoupons = onRequest(
  { region: 'us-central1', memory: '256MiB', timeoutSeconds: 10 },
  async (req, res) => {
    cors(req, res, async () => {
      const { merchant } = req.query;
      if (!merchant) {
        return res.status(400).json({ error: 'Missing merchant' });
      }

      try {
        const db = admin.firestore();
        const doc = await db.collection('coupons').doc(merchant.toLowerCase()).get();
        if (!doc.exists) {
          return res.json({ codes: [] });
        }
        return res.json(doc.data());
      } catch (error) {
        console.error('getCoupons error:', error);
        return res.status(500).json({ error: 'Internal error' });
      }
    });
  }
);

if (process.env.STRIPE_SECRET_KEY) {
  const { createCheckoutSession, handleWebhook } = require('./src/stripe');

  exports.stripeCheckout = onRequest(
    { region: 'us-central1' },
    async (req, res) => {
      cors(req, res, async () => {
        if (req.method !== 'POST') {
          return res.status(405).json({ error: 'Method not allowed' });
        }
        try {
          const url = await createCheckoutSession(req.body.userId, req.body.userEmail);
          return res.json({ url });
        } catch (error) {
          console.error('stripeCheckout error:', error);
          return res.status(500).json({ error: 'Failed to create checkout session' });
        }
      });
    }
  );

  exports.stripeWebhook = onRequest(
    { region: 'us-central1', rawBody: true },
    async (req, res) => {
      cors(req, res, async () => {
        try {
          await handleWebhook(req);
          return res.json({ received: true });
        } catch (error) {
          console.error('stripeWebhook error:', error);
          return res.status(400).json({ error: error.message });
        }
      });
    }
  );
} else {
  exports.stripeCheckout = onRequest(
    { region: 'us-central1' },
    (req, res) => {
      cors(req, res, () => {
        res.status(501).json({ error: 'Stripe not configured. Set STRIPE_SECRET_KEY to enable.' });
      });
    }
  );

  exports.stripeWebhook = onRequest(
    { region: 'us-central1' },
    (req, res) => {
      cors(req, res, () => {
        res.status(501).json({ error: 'Stripe not configured.' });
      });
    }
  );
}
