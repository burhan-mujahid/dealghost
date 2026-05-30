const crypto = require('crypto');
const axios = require('axios');

const AMAZON_ACCESS_KEY = process.env.AMAZON_ACCESS_KEY;
const AMAZON_SECRET_KEY = process.env.AMAZON_SECRET_KEY;
const AMAZON_PARTNER_TAG = process.env.AMAZON_PARTNER_TAG;
const AMAZON_HOST = 'webservices.amazon.com';
const AMAZON_REGION = 'us-east-1';

async function searchAmazon(keyword) {
  const payload = {
    Keywords: keyword,
    Resources: [
      'Offers.Listings.Price',
      'ItemInfo.Title',
      'Images.Primary.Small'
    ],
    PartnerTag: AMAZON_PARTNER_TAG,
    PartnerType: 'Associates',
    Marketplace: 'www.amazon.com',
    Operation: 'SearchItems'
  };

  const response = await signedAmazonRequest('SearchItems', payload);
  const items = response?.data?.SearchResult?.Items;

  if (!items || items.length === 0) return null;

  const item = items[0];
  const listing = item?.Offers?.Listings?.[0];
  const price = listing?.Price?.Amount;

  if (!price) return null;

  return {
    site: 'amazon',
    price: parseFloat(price),
    title: item?.ItemInfo?.Title?.DisplayValue,
    url: generateAffiliateUrl('amazon', item.ASIN),
    affiliateUrl: true
  };
}

function generateAffiliateUrl(site, productId) {
  if (site === 'amazon') {
    return `https://www.amazon.com/dp/${productId}?tag=${AMAZON_PARTNER_TAG}`;
  }
  return null;
}

async function signedAmazonRequest(operation, payload) {
  const timestamp = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const date = timestamp.substr(0, 8);

  const headers = {
    'content-encoding': 'amz-1.0',
    'content-type': 'application/json; charset=utf-8',
    'host': AMAZON_HOST,
    'x-amz-date': timestamp,
    'x-amz-target': `com.amazon.paapi5.v1.ProductAdvertisingAPIv1.${operation}`
  };

  const bodyString = JSON.stringify(payload);
  const signature = signRequest(bodyString, headers, date, timestamp);

  headers['Authorization'] = signature;

  return axios.post(
    `https://${AMAZON_HOST}/paapi5/${operation.toLowerCase()}`,
    bodyString,
    { headers }
  );
}

function signRequest(body, headers, date, timestamp) {
  const signedHeaders = Object.keys(headers).sort().join(';');
  const canonicalHeaders = Object.entries(headers)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}\n`)
    .join('');

  const canonicalRequest = [
    'POST',
    '/paapi5/searchitems',
    '',
    canonicalHeaders,
    signedHeaders,
    crypto.createHash('sha256').update(body).digest('hex')
  ].join('\n');

  const credentialScope = `${date}/${AMAZON_REGION}/ProductAdvertisingAPI/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    timestamp,
    credentialScope,
    crypto.createHash('sha256').update(canonicalRequest).digest('hex')
  ].join('\n');

  const signingKey = getSigningKey(date);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign).digest('hex');

  return `AWS4-HMAC-SHA256 Credential=${AMAZON_ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;
}

function getSigningKey(date) {
  const kDate = crypto.createHmac('sha256', `AWS4${AMAZON_SECRET_KEY}`).update(date).digest();
  const kRegion = crypto.createHmac('sha256', kDate).update(AMAZON_REGION).digest();
  const kService = crypto.createHmac('sha256', kRegion).update('ProductAdvertisingAPI').digest();
  return crypto.createHmac('sha256', kService).update('aws4_request').digest();
}

async function getAmazonPrice(title) {
  if (!title) return null;
  return searchAmazon(title.substring(0, 100));
}

module.exports = { getAmazonPrice, generateAffiliateUrl };
