const AFFILIATE_CONFIG = {
  amazon: {
    tag: process.env.AMAZON_PARTNER_TAG,
    transform: (url, asin) => `https://www.amazon.com/dp/${asin}?tag=${process.env.AMAZON_PARTNER_TAG}`
  },
  walmart: {
    transform: (url) => `${url}&affId=${process.env.RAKUTEN_WALMART_AFFILIATE_ID}`
  },
  ebay: {
    transform: (url, itemId) =>
      `https://www.ebay.com/itm/${itemId}?mkevt=1&mkcid=1&mkrid=711-53200-19255-0&campid=${process.env.EBAY_CAMPAIGN_ID}&toolid=10001`
  },
  default: {
    transform: (url) => url
  }
};

function generateAffiliateUrl(site, productId, originalUrl) {
  const config = AFFILIATE_CONFIG[site] || AFFILIATE_CONFIG.default;
  try {
    return config.transform(originalUrl, productId);
  } catch {
    return originalUrl;
  }
}

module.exports = { generateAffiliateUrl };
