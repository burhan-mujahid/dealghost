const axios = require('axios');
const cheerio = require('cheerio');

async function scrapeCouponsDotCom(merchants) {
  const results = {};

  for (const merchant of merchants) {
    try {
      const url = `https://www.coupons.com/store/coupons/${merchant}.com`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DealGhostBot/1.0)',
          'Accept': 'text/html'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      const coupons = [];

      $('.coupon-card').each((_, el) => {
        const code = $(el).attr('data-code') || $(el).find('.code').text().trim();
        const description = $(el).find('.description, .title').text().trim();

        if (code && code.length > 2) {
          coupons.push({
            code: code.toUpperCase(),
            description,
            source: 'couponsdotcom',
            scrapedAt: new Date().toISOString()
          });
        }
      });

      if (coupons.length > 0) {
        results[merchant] = coupons;
      }

      await sleep(1500);
    } catch (err) {
      console.warn(`Coupons.com: failed for ${merchant}:`, err.message);
    }
  }

  return results;
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

module.exports = { scrapeCouponsDotCom };
