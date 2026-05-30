const axios = require('axios');
const cheerio = require('cheerio');

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
];

async function getAmazonPrice(title) {
  if (!title) return null;

  for (const ua of USER_AGENTS) {
    try {
      const response = await axios.get('https://www.amazon.com/s', {
        params: { k: title.substring(0, 100), language: 'en_US' },
        headers: {
          'User-Agent': ua,
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        timeout: 15000,
      });

      const $ = cheerio.load(response.data);
      let bestResult = null;

      $('div[data-component-type="s-search-result"]').each((_, el) => {
        const $el = $(el);
        const asin = $el.attr('data-asin');
        if (!asin || !asin.match(/^[A-Z0-9]{10}$/)) return;

        const titleEl = $el.find('h2 a').text().trim() || $el.find('h2').attr('aria-label') || '';
        if (!titleEl) return;

        const link = $el.find('h2 a').attr('href') || '';
        const fullUrl = link.startsWith('http') ? link : `https://www.amazon.com${link}`;

        let price = 0;

        const offscreen = $el.find('span.a-price:not(.a-text-price) span.a-offscreen').first();
        if (offscreen.length) {
          const match = offscreen.text().match(/[\d,]+\.?\d*/);
          if (match) price = parseFloat(match[0].replace(',', ''));
        }

        if (!price) {
          const whole = $el.find('span.a-price:not(.a-text-price) span.a-price-whole').first();
          if (whole.length) {
            price = parseFloat(whole.text().replace(/[^\d.]/g, ''));
            const frac = $el.find('span.a-price:not(.a-text-price) span.a-price-fraction').first();
            if (frac.length) {
              price += parseFloat(frac.text().replace(/[^\d]/g, '')) / 100;
            }
          }
        }

        if (price <= 0 || price > 50000) return;

        if (!bestResult || price < bestResult.price) {
          bestResult = { site: 'amazon', price, title: titleEl, url: fullUrl, affiliateUrl: true };
        }
      });

      return bestResult;
    } catch (error) {
      if (error.response?.status === 503) continue;
      console.error('Amazon scrape error:', error.message);
      return null;
    }
  }

  return null;
}

module.exports = { getAmazonPrice };
