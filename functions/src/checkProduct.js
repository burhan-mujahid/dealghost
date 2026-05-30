const { getAmazonPrice } = require('./amazonApi');
const { getWalmartPrice } = require('./walmartApi');
const { getEbayPrice } = require('./ebayApi');
const { getCoupons } = require('./coupons');
const { getCashback } = require('./cashback');
const { getPriceHistory, recordPrice } = require('./priceHistory');

async function checkProductHandler(req, res) {
  const { site, productId, title, currentPrice, merchant } = req.body;

  if (!productId || !site) {
    return res.status(400).json({ error: 'Missing productId or site' });
  }

  try {
    const [prices, coupons, cashback, priceHistory] = await Promise.allSettled([
      getCrossSitePrices(site, productId, title, currentPrice),
      getCoupons(merchant),
      getCashback(merchant),
      getPriceHistory(site, productId)
    ]);

    if (currentPrice) {
      recordPrice(site, productId, currentPrice).catch(() => {});
    }

    return res.json({
      success: true,
      currentPrice,
      prices: prices.status === 'fulfilled' ? prices.value : [],
      coupons: coupons.status === 'fulfilled' ? coupons.value : [],
      cashback: cashback.status === 'fulfilled' ? cashback.value : null,
      priceHistory: priceHistory.status === 'fulfilled' ? priceHistory.value : null
    });
  } catch (error) {
    console.error('checkProduct error:', error);
    return res.status(500).json({ error: 'Internal error' });
  }
}

async function getCrossSitePrices(site, productId, title, currentPrice) {
  const checks = [];

  if (site !== 'amazon') checks.push(getAmazonPrice(title));
  if (site !== 'walmart') checks.push(getWalmartPrice(title));
  if (site !== 'ebay') checks.push(getEbayPrice(title));

  const results = await Promise.allSettled(checks);

  return results
    .filter(r => r.status === 'fulfilled' && r.value && r.value.price)
    .map(r => r.value)
    .filter(p => p.price < currentPrice)
    .sort((a, b) => a.price - b.price);
}

module.exports = { checkProductHandler };
