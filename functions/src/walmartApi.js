const axios = require('axios');
const crypto = require('crypto');

const WALMART_CONSUMER_ID = process.env.WALMART_CONSUMER_ID;
const WALMART_PRIVATE_KEY = process.env.WALMART_PRIVATE_KEY;
const WALMART_AFFILIATE_ID = process.env.WALMART_AFFILIATE_ID;

async function getWalmartPrice(title) {
  if (!title) return null;

  try {
    const timestamp = Date.now().toString();
    const signature = signWalmartRequest(timestamp);

    const response = await axios.get('https://developer.api.walmart.com/api-proxy/service/affil/product/v2/search', {
      params: {
        query: title.substring(0, 80),
        numItems: 3,
        responseGroup: 'base'
      },
      headers: {
        'WM_SEC.KEY_VERSION': '1',
        'WM_CONSUMER.ID': WALMART_CONSUMER_ID,
        'WM_CONSUMER.INTIMESTAMP': timestamp,
        'WM_SEC.AUTH_SIGNATURE': signature,
        'WM_SVC.NAME': 'Walmart Marketplace',
        'WM_QOS.CORRELATION_ID': crypto.randomUUID()
      }
    });

    const items = response.data?.items;
    if (!items || items.length === 0) return null;

    const item = items[0];
    return {
      site: 'walmart',
      price: item.salePrice || item.msrp,
      title: item.name,
      url: item.productUrl,
      affiliateUrl: false
    };
  } catch (error) {
    console.error('Walmart API error:', error.message);
    return null;
  }
}

function signWalmartRequest(timestamp) {
  const message = `${WALMART_CONSUMER_ID}\n${timestamp}\n1\n`;
  const privateKey = crypto.createPrivateKey(WALMART_PRIVATE_KEY);
  return crypto.sign('sha256', Buffer.from(message), privateKey).toString('base64');
}

module.exports = { getWalmartPrice };
