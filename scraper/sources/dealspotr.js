const axios = require('axios');
const cheerio = require('cheerio');

async function scrapeDealspotr(merchants) {
  const results = {};

  for (const merchant of merchants) {
    try {
      const url = `https://dealspotr.com/promo-codes/${merchant}`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DealGhostBot/1.0)',
          'Accept': 'text/html'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      const coupons = [];

      $('[class*="coupon"], [class*="promo"]').each((_, el) => {
        const code = $(el).find('[class*="code"]').text().trim();
        const description = $(el).find('[class*="description"], [class*="title"]').text().trim();

        if (code && code.length > 2) {
          coupons.push({
            code: code.toUpperCase(),
            description,
            source: 'dealspotr',
            scrapedAt: new Date().toISOString()
          });
        }
      });

      if (coupons.length > 0) {
        results[merchant] = coupons;
      }

      await sleep(1500);
    } catch (err) {
      console.warn(`Dealspotr: failed for ${merchant}:`, err.message);
    }
  }

  return results;
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

module.exports = { scrapeDealspotr };
