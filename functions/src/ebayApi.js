const axios = require('axios');

const EBAY_CLIENT_ID = process.env.EBAY_CLIENT_ID;
const EBAY_CLIENT_SECRET = process.env.EBAY_CLIENT_SECRET;

let ebayToken = null;
let tokenExpiry = 0;

async function getEbayToken() {
  if (ebayToken && Date.now() < tokenExpiry) return ebayToken;

  const credentials = Buffer.from(`${EBAY_CLIENT_ID}:${EBAY_CLIENT_SECRET}`).toString('base64');
  const response = await axios.post(
    'https://api.ebay.com/identity/v1/oauth2/token',
    'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope',
    {
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    }
  );

  ebayToken = response.data.access_token;
  tokenExpiry = Date.now() + (response.data.expires_in - 60) * 1000;
  return ebayToken;
}

async function getEbayPrice(title) {
  if (!title) return null;

  try {
    const token = await getEbayToken();
    const response = await axios.get('https://api.ebay.com/buy/browse/v1/item_summary/search', {
      params: {
        q: title.substring(0, 100),
        limit: 3,
        filter: 'conditions:{NEW},buyingOptions:{FIXED_PRICE}'
      },
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US'
      }
    });

    const items = response.data?.itemSummaries;
    if (!items || items.length === 0) return null;

    const item = items[0];
    return {
      site: 'ebay',
      price: parseFloat(item.price?.value),
      title: item.title,
      url: item.itemWebUrl,
      affiliateUrl: false
    };
  } catch (error) {
    console.error('eBay API error:', error.message);
    return null;
  }
}

module.exports = { getEbayPrice };
