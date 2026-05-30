const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
];

async function getWalmartPrice(title) {
  if (!title) return null;

  for (const ua of USER_AGENTS) {
    try {
      const response = await axios.get('https://www.walmart.com/search', {
        params: { q: title.substring(0, 80) },
        headers: {
          'User-Agent': ua,
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        timeout: 15000,
      });

      const $ = cheerio.load(response.data);
      let bestResult = null;

      const items = $('[data-testid="item"], [class*="search-result"], div[data-item-id]');
      if (!items.length) return null;

      items.each((_, el) => {
        const $el = $(el);

        const titleEl = $el.find('[data-automation-id="product-title"], [class*="product-title"], [itemprop="name"], h2, [class*="title"] a, a[link-identifier="item-title"]').first().text().trim()
          || $el.find('a[class*="product-title"], a[class*="itemTitle"]').first().text().trim();
        if (!titleEl) return;

        const link = $el.find('a').first().attr('href') || '';
        const fullUrl = link.startsWith('http') ? link : `https://www.walmart.com${link}`;

        let price = 0;
        const priceEl = $el.find('[itemprop="price"], [data-automation-id="product-price"], [class*="price-main"], span[class*="price"]').first();
        if (priceEl.length) {
          const content = priceEl.attr('content') || priceEl.text();
          const match = content.replace(',', '').match(/[\d.]+/);
          if (match) price = parseFloat(match[0]);
        }

        if (!price) {
          const dollarEl = $el.find('[class*="dollar"], [class*="price-char"]').first();
          const centEl = $el.find('[class*="cent"]').first();
          if (dollarEl.length) {
            price = parseFloat(dollarEl.text().replace(/[^\d]/g, ''));
            if (centEl.length) price += parseFloat(centEl.text().replace(/[^\d]/g, '')) / 100;
          }
        }

        if (price <= 0 || price > 50000) return;

        if (!bestResult || price < bestResult.price) {
          bestResult = { site: 'walmart', price, title: titleEl, url: fullUrl, affiliateUrl: false };
        }
      });

      return bestResult;
    } catch (error) {
      if (error.response?.status === 403 || error.response?.status === 429) continue;
      console.error('Walmart scrape error:', error.message);
      return null;
    }
  }

  return null;
}

module.exports = { getWalmartPrice };
