const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
];

async function getEbayPrice(title) {
  if (!title) return null;

  for (const ua of USER_AGENTS) {
    try {
      const response = await axios.get('https://www.ebay.com/sch/i.html', {
        params: { _nkw: title.substring(0, 100), _sop: 15 },
        headers: {
          'User-Agent': ua,
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        timeout: 15000,
      });

      const pageTitle = response.data.match(/<title>([^<]*)<\/title>/i);
      if (pageTitle && pageTitle[1].includes('Access Denied')) return null;

      const $ = cheerio.load(response.data);
      let bestResult = null;

      $('li.s-item').each((_, el) => {
        const $el = $(el);

        const titleEl = $el.find('div.s-item__title span').first().text().trim();
        if (!titleEl || titleEl === 'Shop on eBay') return;

        const link = $el.find('a.s-item__link').attr('href') || '';
        const cleanUrl = link.split('?')[0];

        const priceText = $el.find('span.s-item__price').first().text();
        const priceMatch = priceText.replace(',', '').match(/[\d.]+/);
        const price = priceMatch ? parseFloat(priceMatch[0]) : 0;

        if (price <= 0 || price > 50000) return;

        if (!bestResult || price < bestResult.price) {
          bestResult = { site: 'ebay', price, title: titleEl, url: cleanUrl, affiliateUrl: false };
        }
      });

      return bestResult;
    } catch (error) {
      if (error.response?.status === 403 || error.response?.status === 429) continue;
      console.error('eBay scrape error:', error.message);
      return null;
    }
  }

  return null;
}

module.exports = { getEbayPrice };
