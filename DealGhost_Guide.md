# DealGhost — Complete Development Guide

> **One-line promise:** Sits in your browser and silently stacks coupons, cashback, and cross-site price comparisons on every online purchase — all at once.
>
> **Revenue model:** Affiliate commissions (free to users) + $4/mo Pro tier
>
> **Total monthly infrastructure cost: $0 (+ $5 one-time Chrome Web Store fee)**

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [How It Works — Architecture](#2-how-it-works--architecture)
3. [Tech Stack](#3-tech-stack)
4. [Project Structure](#4-project-structure)
5. [Module 1 — Firebase Setup](#5-module-1--firebase-setup)
6. [Module 2 — Chrome Extension](#6-module-2--chrome-extension)
7. [Module 3 — Site Parsers](#7-module-3--site-parsers)
8. [Module 4 — Firebase Functions (Backend API)](#8-module-4--firebase-functions-backend-api)
9. [Module 5 — Amazon PA API Integration](#9-module-5--amazon-pa-api-integration)
10. [Module 6 — Walmart & eBay API Integration](#10-module-6--walmart--ebay-api-integration)
11. [Module 7 — Coupon Scraper (GitHub Actions)](#11-module-7--coupon-scraper-github-actions)
12. [Module 8 — Cashback Rates Feed](#12-module-8--cashback-rates-feed)
13. [Module 9 — Price History](#13-module-9--price-history)
14. [Module 10 — Auto-Apply Coupons on Checkout](#14-module-10--auto-apply-coupons-on-checkout)
15. [Module 11 — Affiliate Link Generation](#15-module-11--affiliate-link-generation)
16. [Module 12 — Extension Popup UI](#16-module-12--extension-popup-ui)
17. [Module 13 — Pro Tier & Monetization](#17-module-13--pro-tier--monetization)
18. [Module 14 — Chrome Web Store Submission](#18-module-14--chrome-web-store-submission)
19. [4-Week Build Roadmap](#19-4-week-build-roadmap)
20. [Environment Variables Reference](#20-environment-variables-reference)
21. [Cost Breakdown](#21-cost-breakdown)
22. [Launch Checklist](#22-launch-checklist)

---

## 1. Project Overview

### What DealGhost Does

DealGhost is a Chrome extension that activates automatically whenever a user visits a supported shopping site. It performs four actions simultaneously in the background:

1. **Cross-site price check** — finds the same product cheaper on other platforms
2. **Coupon lookup** — finds and auto-applies valid coupon codes
3. **Cashback discovery** — shows available cashback rates from affiliate networks
4. **Price history** — shows whether the current price is actually a good deal

### Why It Works at User #1

DealGhost does NOT rely on crowd-sourced data. The data sources are:

- **Official retail APIs** (Amazon, Walmart, eBay) — live data, no scraping
- **Nightly coupon scraper** (GitHub Actions) — runs before anyone installs the extension
- **Affiliate network feeds** — static daily feeds from Rakuten, CJ, etc.
- **Self-built price history** — seeds from public data, grows passively

Every feature works from the moment the first user installs it.

### Revenue Model

| Stream | How | When it pays |
|--------|-----|-------------|
| Affiliate commissions | User clicks through to buy | Immediately |
| Amazon Associates | 1–10% of sale value | Within 24hrs of install |
| Pro tier ($4/mo) | Unlimited price history + alerts | After launch |

---

## 2. How It Works — Architecture

### Request Flow (Per Product Page Visit)

```
User visits amazon.com/dp/B08XYZ
        ↓
Content Script wakes up (detects supported site)
        ↓
Extracts: { productName, ASIN, currentPrice, site: "amazon" }
        ↓
Sends to Firebase Function: POST /api/check-product
        ↓
Firebase Function runs 4 tasks in parallel:
  ├── Amazon PA API → confirms price, gets product metadata
  ├── Walmart API  → searches for same product by UPC/name
  ├── eBay API     → searches for same product
  └── Firestore    → reads cached coupons + cashback for this merchant
        ↓
Response returned in ~2–3 seconds:
  {
    prices: [ {site: "walmart", price: 39.99, url: "..."}, ... ],
    coupons: [ {code: "SAVE10", discount: "10%"}, ... ],
    cashback: { network: "Rakuten", rate: "5%", url: "..." },
    priceHistory: { lowest: 34.99, average: 47.00, isGoodDeal: true }
  }
        ↓
Extension popup renders the results
        ↓
User clicks affiliate link → you earn commission
```

### Nightly Coupon Scraper Flow (Independent of Users)

```
GitHub Actions triggers at 2:00 AM UTC daily
        ↓
Node.js script runs (no VPS needed — GitHub provides compute)
        ↓
Scrapes: RetailMeNot, Coupons.com, Dealspotr
        ↓
Validates: tests each coupon code format
        ↓
Writes to Firestore: coupons/{merchantId}/codes/[...]
        ↓
Extension reads from Firestore on next user visit
```

---

## 3. Tech Stack

| Layer | Technology | Cost |
|-------|-----------|------|
| Chrome Extension | Vanilla JS, Manifest V3 | Free |
| Backend Functions | Firebase Functions (Node.js) | Free |
| Database | Firebase Firestore | Free |
| Auth | Firebase Auth | Free |
| Extension Hosting | Firebase Hosting | Free |
| Amazon prices | Amazon Product Advertising API | Free |
| Walmart prices | Walmart Open API | Free |
| eBay prices | eBay Browse API | Free |
| Coupon scraping | GitHub Actions (nightly cron) | Free |
| Email notifications | Resend | Free (3K/mo) |
| Payments | Stripe | 2.9% of revenue only |
| **Monthly total** | | **$0** |

### Why Not a VPS?

- Coupon scraping runs once nightly — GitHub Actions provides free compute for this
- Price lookups use official APIs (no scraping infrastructure needed)
- Firebase Functions handles all real-time backend logic
- No always-on server required anywhere in the stack

---

## 4. Project Structure

```
dealghost/
├── extension/                  # Chrome extension
│   ├── manifest.json
│   ├── background.js           # Service worker
│   ├── content/
│   │   ├── content.js          # Main content script
│   │   ├── checkout.js         # Auto-apply coupons on checkout
│   │   └── parsers/            # Site-specific product extractors
│   │       ├── amazon.js
│   │       ├── walmart.js
│   │       ├── ebay.js
│   │       ├── aliexpress.js
│   │       └── noon.js
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.js
│   │   └── popup.css
│   └── icons/
│       ├── icon16.png
│       ├── icon48.png
│       └── icon128.png
│
├── functions/                  # Firebase Functions (backend)
│   ├── index.js                # Function entry points
│   ├── src/
│   │   ├── checkProduct.js     # Main product check orchestrator
│   │   ├── amazonApi.js        # Amazon PA API client
│   │   ├── walmartApi.js       # Walmart API client
│   │   ├── ebayApi.js          # eBay API client
│   │   ├── coupons.js          # Coupon lookup from Firestore
│   │   ├── cashback.js         # Cashback rate lookup
│   │   ├── priceHistory.js     # Price history read/write
│   │   └── affiliateLinks.js   # Affiliate URL generation
│   └── package.json
│
├── scraper/                    # Coupon scraper (runs via GitHub Actions)
│   ├── index.js                # Main scraper entry
│   ├── sources/
│   │   ├── retailmenot.js
│   │   ├── couponsdotcom.js
│   │   └── dealspotr.js
│   ├── utils/
│   │   └── firestore.js        # Writes results to Firebase
│   └── package.json
│
├── .github/
│   └── workflows/
│       └── scrape-coupons.yml  # Nightly GitHub Actions job
│
├── firestore.rules             # Firestore security rules
├── firestore.indexes.json
├── firebase.json
└── .env.example
```

---

## 5. Module 1 — Firebase Setup

### Step 1: Create Firebase Project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it `dealghost`
3. Disable Google Analytics (not needed)
4. Click **Create project**

### Step 2: Enable Services

In the Firebase console, enable:
- **Firestore Database** → Create database → Start in **production mode** → Choose region (us-central1 recommended)
- **Firebase Functions** → Upgrade to Blaze plan (pay-as-you-go — required for Functions, but free within limits)
- **Firebase Hosting** → Click Get started
- **Firebase Auth** → Enable **Anonymous** sign-in (for tracking free vs pro users without requiring signup)

### Step 3: Install Firebase CLI

```bash
npm install -g firebase-tools
firebase login
firebase init
```

Select: Functions, Firestore, Hosting

### Step 4: Firestore Security Rules

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Coupons — readable by all, writable only by admin (scraper)
    match /coupons/{merchantId}/{document=**} {
      allow read: if true;
      allow write: if false; // only Firebase Admin SDK (scraper) can write
    }

    // Cashback rates — publicly readable
    match /cashback/{merchantId} {
      allow read: if true;
      allow write: if false;
    }

    // Price history — readable by all, extension can write
    match /priceHistory/{productId} {
      allow read: if true;
      allow write: if true; // extension writes new price points
    }

    // Users — authenticated users only
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### Step 5: Firestore Data Structure

```
Firestore
├── coupons/
│   ├── amazon/
│   │   └── codes: [ {code: "SAVE10", type: "percent", value: 10, verified: true, lastSeen: timestamp} ]
│   ├── walmart/
│   └── nike/
│
├── cashback/
│   ├── amazon:    { rate: "3%", network: "Rakuten", url: "https://...", updated: timestamp }
│   ├── walmart:   { rate: "5%", network: "TopCashback", url: "https://..." }
│   └── nike:      { rate: "8%", network: "Rakuten", url: "https://..." }
│
├── priceHistory/
│   ├── amazon_B08XYZ123/
│   │   └── points: [ {price: 49.99, timestamp: ...}, {price: 44.99, timestamp: ...} ]
│   └── walmart_123456789/
│
└── users/
    └── {uid}/
        └── { plan: "free"|"pro", installedAt: timestamp, stripeCustomerId: "..." }
```

---

## 6. Module 2 — Chrome Extension

### manifest.json

```json
{
  "manifest_version": 3,
  "name": "DealGhost",
  "version": "1.0.0",
  "description": "Automatically finds better prices, coupons, and cashback on everything you shop.",
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  },
  "permissions": [
    "activeTab",
    "storage",
    "scripting"
  ],
  "host_permissions": [
    "https://www.amazon.com/*",
    "https://www.amazon.co.uk/*",
    "https://www.amazon.de/*",
    "https://www.walmart.com/*",
    "https://www.ebay.com/*",
    "https://www.aliexpress.com/*",
    "https://www.noon.com/*",
    "https://*.firebasefunctions.net/*"
  ],
  "background": {
    "service_worker": "background.js"
  },
  "content_scripts": [
    {
      "matches": [
        "https://www.amazon.com/dp/*",
        "https://www.amazon.com/gp/product/*",
        "https://www.walmart.com/ip/*",
        "https://www.ebay.com/itm/*",
        "https://www.aliexpress.com/item/*",
        "https://www.noon.com/*/p/*"
      ],
      "js": ["content/content.js"],
      "run_at": "document_idle"
    },
    {
      "matches": [
        "https://www.amazon.com/gp/buy/*",
        "https://www.amazon.com/checkout/*",
        "https://www.walmart.com/checkout/*",
        "https://www.ebay.com/buy/*"
      ],
      "js": ["content/checkout.js"],
      "run_at": "document_idle"
    }
  ],
  "action": {
    "default_popup": "popup/popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "48": "icons/icon48.png"
    }
  }
}
```

### background.js (Service Worker)

```javascript
// background.js
// Handles messages between content scripts and popup
// Manages extension state

const FIREBASE_FUNCTION_URL = 'https://us-central1-dealghost.cloudfunctions.net';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CHECK_PRODUCT') {
    checkProduct(message.data).then(sendResponse);
    return true; // keep channel open for async response
  }

  if (message.type === 'GET_CACHED_RESULT') {
    chrome.storage.session.get(message.key, (result) => {
      sendResponse(result[message.key] || null);
    });
    return true;
  }
});

async function checkProduct(productData) {
  // Check session cache first (avoid re-fetching same product)
  const cacheKey = `product_${productData.site}_${productData.productId}`;
  const cached = await getCached(cacheKey);
  if (cached) return cached;

  try {
    const response = await fetch(`${FIREBASE_FUNCTION_URL}/api/checkProduct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData)
    });

    const result = await response.json();

    // Cache for 2 hours
    await setCached(cacheKey, result, 7200);
    return result;
  } catch (error) {
    console.error('DealGhost API error:', error);
    return null;
  }
}

function getCached(key) {
  return new Promise((resolve) => {
    chrome.storage.session.get(key, (result) => {
      const item = result[key];
      if (item && item.expiry > Date.now()) {
        resolve(item.data);
      } else {
        resolve(null);
      }
    });
  });
}

function setCached(key, data, ttlSeconds) {
  return new Promise((resolve) => {
    chrome.storage.session.set({
      [key]: { data, expiry: Date.now() + ttlSeconds * 1000 }
    }, resolve);
  });
}
```

### content/content.js (Main Content Script)

```javascript
// content/content.js
// Runs on product pages — detects product, triggers API call, shows UI

(async () => {
  // Detect which site we're on and extract product data
  const parser = getParser(window.location.hostname);
  if (!parser) return;

  const productData = parser.extract();
  if (!productData || !productData.productId) return;

  // Show loading indicator
  showLoadingBadge();

  // Ask background script to check product (handles caching + API call)
  const result = await chrome.runtime.sendMessage({
    type: 'CHECK_PRODUCT',
    data: productData
  });

  if (!result) {
    hideLoadingBadge();
    return;
  }

  // Show results badge on page
  showResultsBadge(result);

  // Store result for popup to read
  chrome.storage.session.set({ currentProduct: { productData, result } });
})();

function getParser(hostname) {
  const parsers = {
    'www.amazon.com': () => import('./parsers/amazon.js'),
    'www.walmart.com': () => import('./parsers/walmart.js'),
    'www.ebay.com': () => import('./parsers/ebay.js'),
    'www.aliexpress.com': () => import('./parsers/aliexpress.js'),
    'www.noon.com': () => import('./parsers/noon.js'),
  };

  // Return synchronous parser objects instead of dynamic imports for MV3
  const parserMap = {
    'www.amazon.com': amazonParser,
    'www.walmart.com': walmartParser,
    'www.ebay.com': ebayParser,
  };

  return parserMap[hostname] || null;
}

function showLoadingBadge() {
  const badge = document.createElement('div');
  badge.id = 'dealghost-badge';
  badge.innerHTML = `
    <div style="
      position: fixed; bottom: 20px; right: 20px; z-index: 999999;
      background: #1a1a2e; color: white; padding: 12px 16px;
      border-radius: 12px; font-family: -apple-system, sans-serif;
      font-size: 14px; display: flex; align-items: center; gap: 8px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
    ">
      <span>👻</span> DealGhost scanning...
    </div>
  `;
  document.body.appendChild(badge);
}

function showResultsBadge(result) {
  const badge = document.getElementById('dealghost-badge');
  if (!badge) return;

  const savings = calculateBestSaving(result);
  if (!savings) {
    badge.remove();
    return;
  }

  badge.innerHTML = `
    <div style="
      position: fixed; bottom: 20px; right: 20px; z-index: 999999;
      background: #0f3460; color: white; padding: 14px 18px;
      border-radius: 12px; font-family: -apple-system, sans-serif;
      font-size: 14px; cursor: pointer;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3);
      border: 1px solid #e94560;
    " onclick="this.parentElement.remove(); chrome.runtime.sendMessage({type:'OPEN_POPUP'})">
      <div style="font-weight:600">👻 DealGhost found savings!</div>
      <div style="color: #4ecca3; font-size:16px; font-weight:700; margin-top:4px">
        Save up to ${savings}
      </div>
      <div style="font-size:11px; opacity:0.7; margin-top:2px">Click to see all deals</div>
    </div>
  `;
}

function hideLoadingBadge() {
  document.getElementById('dealghost-badge')?.remove();
}

function calculateBestSaving(result) {
  let maxSaving = 0;

  if (result.prices && result.prices.length > 0) {
    const cheapest = Math.min(...result.prices.map(p => p.price));
    if (result.currentPrice - cheapest > maxSaving) {
      maxSaving = result.currentPrice - cheapest;
    }
  }

  return maxSaving > 0 ? `$${maxSaving.toFixed(2)}` : null;
}
```

---

## 7. Module 3 — Site Parsers

Each parser is a small module that extracts product information from a specific site's DOM.

### content/parsers/amazon.js

```javascript
// Amazon product page parser
const amazonParser = {
  extract() {
    try {
      // Extract ASIN from URL
      const asinMatch = window.location.pathname.match(/\/dp\/([A-Z0-9]{10})/);
      if (!asinMatch) return null;

      const asin = asinMatch[1];

      // Extract product title
      const title = document.getElementById('productTitle')?.textContent?.trim();

      // Extract current price
      const priceEl = document.querySelector('.a-price-whole');
      const fracEl = document.querySelector('.a-price-fraction');
      let price = null;
      if (priceEl) {
        const whole = priceEl.textContent.replace(/[^0-9]/g, '');
        const frac = fracEl?.textContent || '00';
        price = parseFloat(`${whole}.${frac}`);
      }

      // Extract ASIN for affiliate link
      return {
        site: 'amazon',
        productId: asin,
        title,
        currentPrice: price,
        url: window.location.href,
        merchant: 'amazon'
      };
    } catch (e) {
      return null;
    }
  }
};
```

### content/parsers/walmart.js

```javascript
const walmartParser = {
  extract() {
    try {
      // Extract item ID from URL: /ip/product-name/123456789
      const idMatch = window.location.pathname.match(/\/ip\/[^/]+\/(\d+)/);
      if (!idMatch) return null;

      const itemId = idMatch[1];
      const title = document.querySelector('[itemprop="name"]')?.textContent?.trim()
        || document.querySelector('h1')?.textContent?.trim();

      // Walmart price is often in a span with specific attributes
      const priceEl = document.querySelector('[itemprop="price"]');
      const price = priceEl ? parseFloat(priceEl.getAttribute('content')) : null;

      return {
        site: 'walmart',
        productId: itemId,
        title,
        currentPrice: price,
        url: window.location.href,
        merchant: 'walmart'
      };
    } catch (e) {
      return null;
    }
  }
};
```

### content/parsers/ebay.js

```javascript
const ebayParser = {
  extract() {
    try {
      // Extract item ID from URL: /itm/product-name/123456789
      const idMatch = window.location.pathname.match(/\/itm\/[^/]+\/(\d+)/);
      if (!idMatch) return null;

      const itemId = idMatch[1];
      const title = document.querySelector('h1.x-item-title__mainTitle')?.textContent?.trim();

      const priceEl = document.querySelector('.x-price-primary .ux-textspans');
      const price = priceEl
        ? parseFloat(priceEl.textContent.replace(/[^0-9.]/g, ''))
        : null;

      return {
        site: 'ebay',
        productId: itemId,
        title,
        currentPrice: price,
        url: window.location.href,
        merchant: 'ebay'
      };
    } catch (e) {
      return null;
    }
  }
};
```

---

## 8. Module 4 — Firebase Functions (Backend API)

### functions/package.json

```json
{
  "name": "dealghost-functions",
  "version": "1.0.0",
  "engines": { "node": "20" },
  "dependencies": {
    "firebase-admin": "^12.0.0",
    "firebase-functions": "^5.0.0",
    "axios": "^1.6.0",
    "cors": "^2.8.5",
    "crypto-js": "^4.2.0"
  }
}
```

### functions/index.js

```javascript
const { onRequest } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');
const cors = require('cors')({ origin: true });

admin.initializeApp();

const { checkProductHandler } = require('./src/checkProduct');

// Main product check endpoint — called by extension
exports.checkProduct = onRequest(
  { region: 'us-central1', memory: '512MiB', timeoutSeconds: 15 },
  (req, res) => {
    cors(req, res, () => {
      if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
      }
      checkProductHandler(req, res);
    });
  }
);
```

### functions/src/checkProduct.js

```javascript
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
    // Run all lookups in parallel for speed
    const [prices, coupons, cashback, priceHistory] = await Promise.allSettled([
      getCrossSitePrices(site, productId, title, currentPrice),
      getCoupons(merchant),
      getCashback(merchant),
      getPriceHistory(site, productId)
    ]);

    // Record this price point in history (fire and forget)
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

  // Don't re-check the site the user is already on
  if (site !== 'amazon') checks.push(getAmazonPrice(title));
  if (site !== 'walmart') checks.push(getWalmartPrice(title));
  if (site !== 'ebay') checks.push(getEbayPrice(title));

  const results = await Promise.allSettled(checks);

  return results
    .filter(r => r.status === 'fulfilled' && r.value && r.value.price)
    .map(r => r.value)
    .filter(p => p.price < currentPrice) // only show if cheaper
    .sort((a, b) => a.price - b.price);
}

module.exports = { checkProductHandler };
```

---

## 9. Module 5 — Amazon PA API Integration

### Getting Access

1. Sign up for **Amazon Associates**: [affiliate-program.amazon.com](https://affiliate-program.amazon.com)
2. Once approved, go to **Tools → Product Advertising API**
3. Get your: `Access Key`, `Secret Key`, `Partner Tag` (your associate ID)

> **Important:** Amazon requires you to make at least 3 qualifying sales within 180 days to keep API access. Ship fast and promote early.

### functions/src/amazonApi.js

```javascript
const crypto = require('crypto');
const axios = require('axios');

const AMAZON_ACCESS_KEY = process.env.AMAZON_ACCESS_KEY;
const AMAZON_SECRET_KEY = process.env.AMAZON_SECRET_KEY;
const AMAZON_PARTNER_TAG = process.env.AMAZON_PARTNER_TAG;
const AMAZON_HOST = 'webservices.amazon.com';
const AMAZON_REGION = 'us-east-1';

// Get product price by ASIN (when user is on Amazon, we already have the price)
// This is used to search Amazon for a product found on another site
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

// Generate affiliate URL — this is how you earn commission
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
  // AWS Signature Version 4 signing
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
  return searchAmazon(title.substring(0, 100)); // Amazon search has title length limits
}

module.exports = { getAmazonPrice, generateAffiliateUrl };
```

---

## 10. Module 6 — Walmart & eBay API Integration

### Walmart API Setup

1. Sign up at [developer.walmart.com](https://developer.walmart.com) — free
2. Create an app → get `Consumer ID` and `Private Key`

### functions/src/walmartApi.js

```javascript
const axios = require('axios');
const crypto = require('crypto');

const WALMART_CONSUMER_ID = process.env.WALMART_CONSUMER_ID;
const WALMART_PRIVATE_KEY = process.env.WALMART_PRIVATE_KEY;
const WALMART_AFFILIATE_ID = process.env.WALMART_AFFILIATE_ID; // from Impact network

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
      affiliateUrl: false // add Impact affiliate tag to URL if registered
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
```

### eBay API Setup

1. Sign up at [developer.ebay.com](https://developer.ebay.com) — free
2. Create application → get `App ID (Client ID)` and `App Secret`
3. Get OAuth token (client credentials flow)

### functions/src/ebayApi.js

```javascript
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
```

---

## 11. Module 7 — Coupon Scraper (GitHub Actions)

This is the only "scraping" in the entire project. It runs once per night via GitHub Actions — no VPS, no always-on server.

### scraper/package.json

```json
{
  "name": "dealghost-scraper",
  "version": "1.0.0",
  "dependencies": {
    "axios": "^1.6.0",
    "cheerio": "^1.0.0",
    "firebase-admin": "^12.0.0"
  }
}
```

### scraper/index.js

```javascript
const admin = require('firebase-admin');
const { scrapeRetailMeNot } = require('./sources/retailmenot');
const { scrapeCouponsDotCom } = require('./sources/couponsdotcom');
const { scrapeDealspotr } = require('./sources/dealspotr');

// Initialize Firebase Admin with service account from GitHub Secret
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const MERCHANTS = [
  'amazon', 'walmart', 'ebay', 'nike', 'adidas', 'bestbuy',
  'target', 'etsy', 'aliexpress', 'noon', 'asos', 'zara'
];

async function run() {
  console.log('Starting coupon scrape:', new Date().toISOString());

  const allCoupons = {};

  // Scrape all sources in parallel
  const [rmn, cpn, dsp] = await Promise.allSettled([
    scrapeRetailMeNot(MERCHANTS),
    scrapeCouponsDotCom(MERCHANTS),
    scrapeDealspotr(MERCHANTS)
  ]);

  // Merge results per merchant
  const sources = [rmn, cpn, dsp].filter(r => r.status === 'fulfilled').map(r => r.value);

  for (const sourceData of sources) {
    for (const [merchant, coupons] of Object.entries(sourceData)) {
      if (!allCoupons[merchant]) allCoupons[merchant] = [];
      allCoupons[merchant].push(...coupons);
    }
  }

  // Deduplicate by code and write to Firestore
  for (const [merchant, coupons] of Object.entries(allCoupons)) {
    const unique = deduplicateCoupons(coupons);
    await db.collection('coupons').doc(merchant).set({
      codes: unique,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log(`Saved ${unique.length} coupons for ${merchant}`);
  }

  console.log('Scrape complete');
  process.exit(0);
}

function deduplicateCoupons(coupons) {
  const seen = new Set();
  return coupons.filter(c => {
    if (seen.has(c.code)) return false;
    seen.add(c.code);
    return true;
  });
}

run().catch(err => {
  console.error('Scraper failed:', err);
  process.exit(1);
});
```

### scraper/sources/retailmenot.js

```javascript
const axios = require('axios');
const cheerio = require('cheerio');

async function scrapeRetailMeNot(merchants) {
  const results = {};

  for (const merchant of merchants) {
    try {
      const url = `https://www.retailmenot.com/view/${merchant}.com`;
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DealGhostBot/1.0)',
          'Accept': 'text/html'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      const coupons = [];

      // Extract coupon codes from RetailMeNot's HTML structure
      // Note: Selectors may need updating if RetailMeNot changes their layout
      $('[data-code]').each((_, el) => {
        const code = $(el).attr('data-code');
        const description = $(el).closest('[data-offer]').find('.offer-title').text().trim();

        if (code && code.length > 2) {
          coupons.push({
            code: code.toUpperCase(),
            description,
            source: 'retailmenot',
            scrapedAt: new Date().toISOString()
          });
        }
      });

      if (coupons.length > 0) {
        results[merchant] = coupons;
      }

      // Be polite — don't hammer the server
      await sleep(1500);
    } catch (err) {
      console.warn(`RetailMeNot: failed for ${merchant}:`, err.message);
    }
  }

  return results;
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

module.exports = { scrapeRetailMeNot };
```

### .github/workflows/scrape-coupons.yml

```yaml
name: Nightly Coupon Scraper

on:
  schedule:
    - cron: '0 2 * * *'  # Every day at 2:00 AM UTC
  workflow_dispatch:       # Allow manual runs from GitHub UI

jobs:
  scrape:
    runs-on: ubuntu-latest
    timeout-minutes: 30

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: scraper/package-lock.json

      - name: Install dependencies
        working-directory: scraper
        run: npm ci

      - name: Run coupon scraper
        working-directory: scraper
        env:
          FIREBASE_SERVICE_ACCOUNT: ${{ secrets.FIREBASE_SERVICE_ACCOUNT }}
        run: node index.js

      - name: Upload logs on failure
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: scraper-logs
          path: scraper/*.log
```

### Setting Up the GitHub Secret

1. Go to your GitHub repo → **Settings → Secrets and variables → Actions**
2. Click **New repository secret**
3. Name: `FIREBASE_SERVICE_ACCOUNT`
4. Value: Contents of your Firebase service account JSON file
   - Firebase Console → Project Settings → Service Accounts → Generate new private key

---

## 12. Module 8 — Cashback Rates Feed

Cashback rates are stored in Firestore and updated weekly. You pull them from affiliate network feeds.

### functions/src/cashback.js

```javascript
const admin = require('firebase-admin');
const db = admin.firestore();

// Cashback rates are pre-populated in Firestore
// Updated weekly by a simple GitHub Actions job
async function getCashback(merchant) {
  if (!merchant) return null;

  try {
    const doc = await db.collection('cashback').doc(merchant.toLowerCase()).get();
    if (!doc.exists) return null;

    const data = doc.data();

    // Don't serve stale cashback rates (older than 7 days)
    const ageMs = Date.now() - data.updatedAt?.toMillis();
    if (ageMs > 7 * 24 * 60 * 60 * 1000) return null;

    return {
      network: data.network,
      rate: data.rate,
      url: data.affiliateUrl,
      description: `Earn ${data.rate} cashback through ${data.network}`
    };
  } catch (error) {
    console.error('Cashback lookup error:', error);
    return null;
  }
}

module.exports = { getCashback };
```

### Seeding Cashback Data (run once manually)

```javascript
// seed-cashback.js — run locally once to populate Firestore
// node seed-cashback.js

const admin = require('firebase-admin');
const serviceAccount = require('./service-account.json');

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const cashbackRates = {
  amazon: { network: 'Rakuten', rate: '3%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37559' },
  walmart: { network: 'Rakuten', rate: '5%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37558' },
  ebay: { network: 'Rakuten', rate: '1%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37557' },
  nike: { network: 'Rakuten', rate: '8%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37556' },
  adidas: { network: 'Rakuten', rate: '5%', affiliateUrl: 'https://www.rakuten.com/r/YOURID?eeid=37555' },
  bestbuy: { network: 'TopCashback', rate: '2%', affiliateUrl: 'https://www.topcashback.com/ref/YOURID' },
  // Add more merchants here
};

async function seed() {
  for (const [merchant, data] of Object.entries(cashbackRates)) {
    await db.collection('cashback').doc(merchant).set({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log(`Seeded cashback for ${merchant}`);
  }
  process.exit(0);
}

seed();
```

---

## 13. Module 9 — Price History

Price history is built passively. Every time any user views a product, the extension records the price. Over time this builds a rich dataset.

### functions/src/priceHistory.js

```javascript
const admin = require('firebase-admin');
const db = admin.firestore();

async function getPriceHistory(site, productId) {
  const docId = `${site}_${productId}`;

  try {
    const doc = await db.collection('priceHistory').doc(docId).get();
    if (!doc.exists) return null;

    const { points } = doc.data();
    if (!points || points.length === 0) return null;

    const prices = points.map(p => p.price);
    const lowest = Math.min(...prices);
    const highest = Math.max(...prices);
    const average = prices.reduce((a, b) => a + b, 0) / prices.length;
    const current = prices[prices.length - 1];

    return {
      lowest,
      highest,
      average: parseFloat(average.toFixed(2)),
      dataPoints: points.length,
      isGoodDeal: current <= average * 0.95, // good deal if 5% below average
      isLowest: current <= lowest * 1.02,    // within 2% of all-time low
      chart: points.slice(-30)               // last 30 data points for chart
    };
  } catch (error) {
    console.error('Price history error:', error);
    return null;
  }
}

async function recordPrice(site, productId, price) {
  const docId = `${site}_${productId}`;

  await db.collection('priceHistory').doc(docId).set({
    points: admin.firestore.FieldValue.arrayUnion({
      price,
      timestamp: Date.now()
    }),
    lastSeen: admin.firestore.FieldValue.serverTimestamp()
  }, { merge: true });
}

module.exports = { getPriceHistory, recordPrice };
```

---

## 14. Module 10 — Auto-Apply Coupons on Checkout

This is the **viral moment** — the feature that makes people screenshot and share. On checkout pages, the extension automatically tries coupon codes one by one.

### content/checkout.js

```javascript
// Runs on checkout pages
// Detects coupon input field, fetches codes, tries them automatically

(async () => {
  const merchant = detectMerchant(window.location.hostname);
  if (!merchant) return;

  // Wait for checkout page to fully load
  await waitForElement('[data-testid="coupon-input"], #coupon, input[name="couponCode"]', 5000);

  // Fetch coupons from Firestore via Firebase Function
  const coupons = await fetchCoupons(merchant);
  if (!coupons || coupons.length === 0) return;

  // Show the DealGhost trying-coupons overlay
  showCouponOverlay(coupons.length);

  let bestResult = null;

  for (const coupon of coupons.slice(0, 10)) { // try up to 10 codes
    updateOverlay(`Trying ${coupon.code}...`);
    const result = await tryCoupon(merchant, coupon.code);

    if (result.success) {
      bestResult = { code: coupon.code, savings: result.savings };
      break; // stop at first working code
    }

    await sleep(800); // brief pause between attempts
  }

  if (bestResult) {
    showSuccessOverlay(bestResult);
  } else {
    hideOverlay();
  }
})();

function detectMerchant(hostname) {
  const map = {
    'www.amazon.com': 'amazon',
    'www.walmart.com': 'walmart',
    'www.ebay.com': 'ebay',
  };
  return map[hostname] || null;
}

async function fetchCoupons(merchant) {
  try {
    const response = await fetch(
      `https://us-central1-dealghost.cloudfunctions.net/getCoupons?merchant=${merchant}`
    );
    const data = await response.json();
    return data.codes || [];
  } catch {
    return [];
  }
}

async function tryCoupon(merchant, code) {
  // Merchant-specific coupon application logic
  const appliers = {
    amazon: applyAmazonCoupon,
    walmart: applyWalmartCoupon,
  };

  const applier = appliers[merchant];
  if (!applier) return { success: false };

  return applier(code);
}

async function applyAmazonCoupon(code) {
  // Find Amazon's promo code input
  const input = document.querySelector('#couponCode, input[name="coupon"]');
  const button = document.querySelector('#couponSubmit, button[type="submit"]');

  if (!input || !button) return { success: false };

  // Clear and type the code
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.value = code;
  input.dispatchEvent(new Event('input', { bubbles: true }));

  // Wait a moment then click apply
  await sleep(300);
  button.click();

  // Wait for response
  await sleep(2000);

  // Check if discount was applied (Amazon shows savings amount)
  const savingsEl = document.querySelector('.a-color-success, [data-testid="coupon-savings"]');
  if (savingsEl && savingsEl.textContent.includes('-$')) {
    const savings = parseFloat(savingsEl.textContent.replace(/[^0-9.]/g, ''));
    return { success: true, savings };
  }

  return { success: false };
}

function showCouponOverlay(count) {
  const overlay = document.createElement('div');
  overlay.id = 'dealghost-overlay';
  overlay.innerHTML = `
    <div style="
      position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
      z-index: 999999; background: #1a1a2e; color: white;
      padding: 32px 40px; border-radius: 20px; text-align: center;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      border: 1px solid #e94560; min-width: 320px;
    ">
      <div style="font-size: 40px; margin-bottom: 12px">👻</div>
      <div style="font-size: 20px; font-weight: 700; margin-bottom: 8px">DealGhost is working...</div>
      <div id="dg-status" style="color: #4ecca3; font-size: 15px">
        Testing ${count} coupon codes automatically
      </div>
      <div style="margin-top: 16px; height: 4px; background: #333; border-radius: 2px; overflow: hidden;">
        <div id="dg-progress" style="height:100%; background: #4ecca3; width: 0%; transition: width 0.5s;"></div>
      </div>
    </div>
    <div style="
      position: fixed; top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.5); z-index: 999998;
    "></div>
  `;
  document.body.appendChild(overlay);
}

function updateOverlay(message) {
  const el = document.getElementById('dg-status');
  if (el) el.textContent = message;
}

function showSuccessOverlay(result) {
  const overlay = document.getElementById('dealghost-overlay');
  if (!overlay) return;

  overlay.querySelector('div').innerHTML = `
    <div style="font-size: 40px; margin-bottom: 12px">🎉</div>
    <div style="font-size: 20px; font-weight: 700; margin-bottom: 8px">Code Applied!</div>
    <div style="color: #4ecca3; font-size: 28px; font-weight: 700; margin: 12px 0">
      You saved $${result.savings?.toFixed(2) || '?'}
    </div>
    <div style="color: #aaa; font-size: 14px">Code: ${result.code}</div>
    <button onclick="document.getElementById('dealghost-overlay').remove()"
      style="margin-top: 20px; background: #e94560; border: none; color: white;
             padding: 10px 24px; border-radius: 8px; cursor: pointer; font-size: 15px;">
      ✓ Great, thanks!
    </button>
  `;

  // Auto-hide after 8 seconds
  setTimeout(() => overlay?.remove(), 8000);
}

function hideOverlay() {
  document.getElementById('dealghost-overlay')?.remove();
}

function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve) => {
    const el = document.querySelector(selector);
    if (el) return resolve(el);

    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) { observer.disconnect(); resolve(el); }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { observer.disconnect(); resolve(null); }, timeout);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
```

---

## 15. Module 11 — Affiliate Link Generation

Every outbound link from DealGhost should be an affiliate link. This is how you earn commissions.

### Affiliate Networks to Join (all free)

| Network | Merchants | Apply at |
|---------|-----------|---------|
| Amazon Associates | Amazon only | affiliate-program.amazon.com |
| Rakuten Advertising | Walmart, Nike, Adidas, 1000s more | rakutenadvertising.com |
| CJ Affiliate | Best Buy, Overstock, 3000+ more | cj.com |
| ShareASale | Etsy, Reebok, 4000+ more | shareasale.com |
| eBay Partner Network | eBay | partnernetwork.ebay.com |
| Impact | Target, Adidas, Airbnb | impact.com |

### functions/src/affiliateLinks.js

```javascript
const AFFILIATE_CONFIG = {
  amazon: {
    tag: process.env.AMAZON_PARTNER_TAG,
    transform: (url, asin) => `https://www.amazon.com/dp/${asin}?tag=${process.env.AMAZON_PARTNER_TAG}`
  },
  walmart: {
    // Rakuten affiliate link for Walmart
    transform: (url) => `${url}&affId=${process.env.RAKUTEN_WALMART_AFFILIATE_ID}`
  },
  ebay: {
    transform: (url, itemId) =>
      `https://www.ebay.com/itm/${itemId}?mkevt=1&mkcid=1&mkrid=711-53200-19255-0&campid=${process.env.EBAY_CAMPAIGN_ID}&toolid=10001`
  },
  default: {
    // For networks using tracking URLs
    transform: (url) => url // return as-is if no affiliate config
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
```

---

## 16. Module 12 — Extension Popup UI

### popup/popup.html

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 360px; min-height: 200px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0f0f23; color: #ffffff;
    }
    .header {
      background: #1a1a2e; padding: 16px;
      border-bottom: 1px solid #2a2a4e;
      display: flex; align-items: center; gap: 10px;
    }
    .logo { font-size: 24px; }
    .title { font-size: 16px; font-weight: 700; color: #4ecca3; }
    .subtitle { font-size: 11px; color: #888; }
    .content { padding: 16px; }
    .section { margin-bottom: 16px; }
    .section-title {
      font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em;
      color: #888; margin-bottom: 8px;
    }
    .price-item {
      display: flex; justify-content: space-between; align-items: center;
      background: #1a1a2e; border-radius: 8px; padding: 10px 12px;
      margin-bottom: 6px; text-decoration: none; color: white;
      border: 1px solid #2a2a4e;
    }
    .price-item:hover { border-color: #4ecca3; }
    .price-item .site { font-size: 13px; }
    .price-item .price { font-size: 16px; font-weight: 700; color: #4ecca3; }
    .coupon-item {
      display: flex; justify-content: space-between; align-items: center;
      background: #1a1a2e; border-radius: 8px; padding: 10px 12px;
      margin-bottom: 6px; border: 1px solid #2a2a4e;
    }
    .coupon-code {
      font-family: monospace; font-size: 14px; font-weight: 700;
      background: #e94560; padding: 2px 8px; border-radius: 4px;
    }
    .copy-btn {
      background: transparent; border: 1px solid #4ecca3; color: #4ecca3;
      border-radius: 6px; padding: 4px 10px; cursor: pointer; font-size: 12px;
    }
    .cashback-box {
      background: #1a2e1a; border: 1px solid #2d5a2d; border-radius: 8px;
      padding: 12px; display: flex; justify-content: space-between;
    }
    .cashback-rate { font-size: 20px; font-weight: 700; color: #4ecca3; }
    .history-box {
      background: #1a1a2e; border-radius: 8px; padding: 12px;
      border: 1px solid #2a2a4e;
    }
    .history-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .history-label { font-size: 12px; color: #888; }
    .history-val { font-size: 13px; font-weight: 600; }
    .good-deal { color: #4ecca3; }
    .bad-deal { color: #e94560; }
    .empty-state {
      text-align: center; padding: 32px 16px; color: #888;
    }
    .empty-icon { font-size: 40px; margin-bottom: 12px; }
    .loading { text-align: center; padding: 32px; color: #4ecca3; }
    .upgrade-banner {
      background: linear-gradient(135deg, #e94560, #c23152);
      border-radius: 8px; padding: 12px; text-align: center;
      margin-top: 8px;
    }
    .upgrade-btn {
      display: inline-block; margin-top: 8px; background: white;
      color: #e94560; border-radius: 6px; padding: 6px 16px;
      font-weight: 700; font-size: 13px; text-decoration: none; cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">👻</div>
    <div>
      <div class="title">DealGhost</div>
      <div class="subtitle" id="header-subtitle">Finding deals...</div>
    </div>
  </div>

  <div class="content" id="content">
    <div class="loading">Scanning this product...</div>
  </div>

  <script src="popup.js"></script>
</body>
</html>
```

### popup/popup.js

```javascript
document.addEventListener('DOMContentLoaded', async () => {
  // Get current product data from session storage
  const result = await chrome.storage.session.get('currentProduct');
  const data = result.currentProduct;

  if (!data || !data.result) {
    showEmptyState();
    return;
  }

  renderResults(data.productData, data.result);
});

function renderResults(product, result) {
  const subtitle = document.getElementById('header-subtitle');
  subtitle.textContent = product.title?.substring(0, 40) + '...' || 'Current product';

  let html = '';

  // Cross-site prices
  if (result.prices && result.prices.length > 0) {
    html += `<div class="section">
      <div class="section-title">💰 Better prices found</div>`;

    for (const price of result.prices.slice(0, 3)) {
      const saving = result.currentPrice - price.price;
      html += `
        <a class="price-item" href="${price.url}" target="_blank"
           onclick="trackClick('price', '${price.site}')">
          <div>
            <div class="site">${capitalize(price.site)}</div>
            <div style="font-size:11px;color:#888">Save $${saving.toFixed(2)}</div>
          </div>
          <div class="price">$${price.price.toFixed(2)}</div>
        </a>`;
    }
    html += `</div>`;
  }

  // Coupons
  if (result.coupons && result.coupons.length > 0) {
    html += `<div class="section">
      <div class="section-title">🏷️ Coupon codes</div>`;

    for (const coupon of result.coupons.slice(0, 3)) {
      html += `
        <div class="coupon-item">
          <div>
            <span class="coupon-code">${coupon.code}</span>
            <div style="font-size:11px;color:#888;margin-top:4px">${coupon.description || 'Discount available'}</div>
          </div>
          <button class="copy-btn" onclick="copyCode('${coupon.code}', this)">Copy</button>
        </div>`;
    }
    html += `</div>`;
  }

  // Cashback
  if (result.cashback) {
    html += `
      <div class="section">
        <div class="section-title">💵 Cashback available</div>
        <div class="cashback-box">
          <div>
            <div style="font-size:13px">via ${result.cashback.network}</div>
            <div style="font-size:11px;color:#888;margin-top:2px">On your total purchase</div>
          </div>
          <div>
            <div class="cashback-rate">${result.cashback.rate}</div>
            <a href="${result.cashback.url}" target="_blank"
               style="font-size:11px;color:#4ecca3;text-decoration:none">Activate →</a>
          </div>
        </div>
      </div>`;
  }

  // Price history
  if (result.priceHistory) {
    const ph = result.priceHistory;
    const dealClass = ph.isGoodDeal ? 'good-deal' : 'bad-deal';
    const dealText = ph.isLowest ? '🔥 All-time low!' : ph.isGoodDeal ? '✓ Good deal' : '⚠ Seen cheaper';

    html += `
      <div class="section">
        <div class="section-title">📈 Price history</div>
        <div class="history-box">
          <div class="history-row">
            <span class="history-label">All-time low</span>
            <span class="history-val">$${ph.lowest.toFixed(2)}</span>
          </div>
          <div class="history-row">
            <span class="history-label">Average price</span>
            <span class="history-val">$${ph.average.toFixed(2)}</span>
          </div>
          <div class="history-row">
            <span class="history-label">Verdict</span>
            <span class="history-val ${dealClass}">${dealText}</span>
          </div>
        </div>
      </div>`;
  }

  // Nothing found
  if (!result.prices?.length && !result.coupons?.length && !result.cashback && !result.priceHistory) {
    html = `
      <div class="empty-state">
        <div class="empty-icon">👻</div>
        <div>No better deals found for this product right now.</div>
        <div style="font-size:12px;margin-top:8px;color:#666">We'll keep checking as you shop.</div>
      </div>`;
  }

  document.getElementById('content').innerHTML = html;
}

function showEmptyState() {
  document.getElementById('header-subtitle').textContent = 'Visit a product page to start';
  document.getElementById('content').innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">👻</div>
      <div style="font-weight:600;margin-bottom:8px">DealGhost is ready</div>
      <div style="font-size:13px">Visit any product page on Amazon, Walmart, or eBay to see deals automatically.</div>
    </div>`;
}

function copyCode(code, btn) {
  navigator.clipboard.writeText(code).then(() => {
    btn.textContent = 'Copied!';
    btn.style.background = '#4ecca3';
    btn.style.color = '#0f0f23';
    setTimeout(() => {
      btn.textContent = 'Copy';
      btn.style.background = 'transparent';
      btn.style.color = '#4ecca3';
    }, 2000);
  });
}

function trackClick(type, value) {
  // Track affiliate clicks for analytics
  chrome.runtime.sendMessage({ type: 'TRACK_CLICK', data: { type, value } });
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
```

---

## 17. Module 13 — Pro Tier & Monetization

### Free vs Pro

| Feature | Free | Pro ($4/mo) |
|---------|------|------------|
| Cross-site price comparison | ✓ | ✓ |
| Coupon codes | ✓ 3/day | ✓ Unlimited |
| Cashback rates | ✓ | ✓ |
| Price history | Last 7 days | Full history |
| Price drop alerts (email) | ✗ | ✓ |
| Auto-apply coupons | ✓ | ✓ |

### Stripe Integration (Payment)

```javascript
// functions/src/stripe.js
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const admin = require('firebase-admin');
const db = admin.firestore();

// Create checkout session for Pro upgrade
async function createCheckoutSession(userId, userEmail) {
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'subscription',
    customer_email: userEmail,
    line_items: [{
      price: process.env.STRIPE_PRO_PRICE_ID, // create in Stripe dashboard
      quantity: 1,
    }],
    success_url: 'https://dealghost.com/success?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: 'https://dealghost.com/pricing',
    metadata: { userId }
  });

  return session.url;
}

// Stripe webhook — fires when payment succeeds
async function handleWebhook(req) {
  const sig = req.headers['stripe-signature'];
  const event = stripe.webhooks.constructEvent(
    req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET
  );

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = session.metadata.userId;

    // Upgrade user to Pro in Firestore
    await db.collection('users').doc(userId).set({
      plan: 'pro',
      stripeCustomerId: session.customer,
      upgradedAt: admin.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  if (event.type === 'customer.subscription.deleted') {
    // Downgrade user when subscription cancelled
    const subscription = event.data.object;
    const customer = await stripe.customers.retrieve(subscription.customer);
    // Find user by stripeCustomerId and downgrade
    const users = await db.collection('users')
      .where('stripeCustomerId', '==', subscription.customer)
      .get();
    for (const doc of users.docs) {
      await doc.ref.update({ plan: 'free' });
    }
  }
}

module.exports = { createCheckoutSession, handleWebhook };
```

---

## 18. Module 14 — Chrome Web Store Submission

### Requirements Before Submitting

- [ ] Extension tested on Chrome 120+ (latest stable)
- [ ] All 3 icon sizes present (16px, 48px, 128px) — PNG format
- [ ] Privacy policy published (required by Google)
- [ ] Screenshots prepared: 1280×800 or 640×400 (min 1, max 5)
- [ ] Promotional tile: 440×280 PNG

### Privacy Policy (Minimum Required Content)

Host this at `https://dealghost.com/privacy`:

```
DealGhost Privacy Policy

Data we collect:
- Product page URLs when you visit supported shopping sites
- Product prices (to build price history)
- Click events on affiliate links (anonymous)

Data we do NOT collect:
- Your name, email, or any personal information (unless you sign up for Pro)
- Your purchase history or payment information
- Your browsing history outside of supported shopping sites

Data storage: Price history is stored in aggregate, not linked to individual users.
Affiliate links: We earn a commission when you purchase through our links at no cost to you.

Contact: privacy@dealghost.com
```

### Submission Steps

1. Go to [chrome.google.com/webstore/devconsole](https://chrome.google.com/webstore/devconsole)
2. Pay the **$5 one-time developer registration fee**
3. Click **New Item** → Upload your extension as a `.zip` file
4. Fill in:
   - Name: `DealGhost — Price Comparison & Coupons`
   - Short description (132 chars max): `Automatically finds better prices, applies coupons, and shows cashback on every purchase.`
   - Category: `Shopping`
   - Language: English
5. Upload screenshots showing:
   - Screenshot 1: Extension popup with price comparison results
   - Screenshot 2: Auto-apply coupon animation
   - Screenshot 3: Price history chart
6. Add privacy policy URL
7. Submit for review (usually 1–3 business days)

---

## 19. 4-Week Build Roadmap

### Week 1 — Core Extension (Amazon only)

**Goal:** Working extension that shows cross-site prices on Amazon product pages.

- [ ] Set up Firebase project (Firestore + Functions)
- [ ] Create Chrome extension skeleton with manifest.json
- [ ] Build Amazon parser (extract ASIN + price from DOM)
- [ ] Build Firebase Function: `checkProduct` endpoint
- [ ] Integrate Amazon PA API (apply for access immediately — takes 1–3 days)
- [ ] Integrate Walmart API (apply for access — takes 1–3 days)
- [ ] Integrate eBay API (instant access)
- [ ] Build basic popup UI (prices section only)
- [ ] Deploy Firebase Functions
- [ ] Test end-to-end: Amazon page → price comparison in popup

**Milestone:** Open Amazon, see Walmart/eBay prices in popup ✓

---

### Week 2 — Coupons + Cashback

**Goal:** Full coupon and cashback data showing in popup.

- [ ] Build coupon scraper (retailmenot.js, couponsdotcom.js)
- [ ] Set up GitHub repository
- [ ] Configure GitHub Actions workflow (nightly at 2am UTC)
- [ ] Add `FIREBASE_SERVICE_ACCOUNT` to GitHub Secrets
- [ ] Run scraper manually once to populate initial coupon data
- [ ] Build `getCoupons` Firebase Function endpoint
- [ ] Sign up for Rakuten Advertising affiliate program
- [ ] Sign up for CJ Affiliate
- [ ] Seed cashback data into Firestore (`node seed-cashback.js`)
- [ ] Update popup UI to show coupons + cashback sections
- [ ] Add Walmart parser to content scripts
- [ ] Add eBay parser to content scripts

**Milestone:** Full popup showing prices + coupons + cashback ✓

---

### Week 3 — Price History + Auto-Apply

**Goal:** The viral checkout moment. Price history working.

- [ ] Build `priceHistory.js` Firebase Function
- [ ] Seed Amazon price history from CamelCamelCamel public data (optional)
- [ ] Add price recording to `checkProduct` function
- [ ] Add price history section to popup UI
- [ ] Build `checkout.js` content script (auto-apply coupons)
- [ ] Test auto-apply on Amazon checkout
- [ ] Test auto-apply on Walmart checkout
- [ ] Add the savings overlay animation (viral moment)
- [ ] Set up Firebase Anonymous Auth (for free/pro tier tracking)
- [ ] Set up Stripe account + create Pro subscription product ($4/mo)
- [ ] Add upgrade prompt in popup for Pro features

**Milestone:** Checkout auto-apply works and shows savings animation ✓

---

### Week 4 — Polish, Submit, Launch

**Goal:** Live on Chrome Web Store and first users.

- [ ] Add AliExpress parser
- [ ] Add Noon parser (for Middle East market)
- [ ] Polish popup UI (loading states, empty states, animations)
- [ ] Write privacy policy + host on Firebase Hosting
- [ ] Create extension icons (hire on Fiverr or use Figma)
- [ ] Create Chrome Web Store screenshots
- [ ] Zip extension and submit to Chrome Web Store
- [ ] Set up Resend account for email alerts (Pro feature)
- [ ] Deploy all Firebase Functions to production
- [ ] Submit to Chrome Web Store
- [ ] Write Product Hunt launch post
- [ ] Post in Reddit: r/chrome, r/deals, r/frugal, r/personalfinance

**Milestone:** Live on Chrome Web Store ✓

---

## 20. Environment Variables Reference

### Firebase Functions Environment Variables

Set these with:
```bash
firebase functions:secrets:set AMAZON_ACCESS_KEY
```

Or use a `.env` file locally with `firebase emulators:start`.

```bash
# Amazon PA API
AMAZON_ACCESS_KEY=your_amazon_access_key
AMAZON_SECRET_KEY=your_amazon_secret_key
AMAZON_PARTNER_TAG=yoursite-20

# Walmart API
WALMART_CONSUMER_ID=your_consumer_id
WALMART_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
WALMART_AFFILIATE_ID=your_impact_affiliate_id

# eBay API
EBAY_CLIENT_ID=your_ebay_client_id
EBAY_CLIENT_SECRET=your_ebay_client_secret
EBAY_CAMPAIGN_ID=your_ebay_campaign_id

# Stripe
STRIPE_SECRET_KEY=sk_live_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Rakuten
RAKUTEN_WALMART_AFFILIATE_ID=your_rakuten_id
```

### GitHub Actions Secrets

| Secret | Value |
|--------|-------|
| `FIREBASE_SERVICE_ACCOUNT` | Full JSON content of Firebase service account key |

### Extension Constants

In `background.js`, update:
```javascript
const FIREBASE_FUNCTION_URL = 'https://us-central1-YOUR-PROJECT-ID.cloudfunctions.net';
```

---

## 21. Cost Breakdown

### Monthly Fixed Costs

| Service | Free Limit | Cost After Limit |
|---------|-----------|-----------------|
| Firebase Firestore | 1GB storage, 50K reads/day | $0.18/GB |
| Firebase Functions | 2M calls/mo | $0.40/million |
| Firebase Hosting | 10GB storage, 360MB/day | $0.026/GB |
| Resend (email) | 3,000 emails/mo | $20/mo for 50K |
| GitHub Actions | 2,000 min/mo | $0.008/min |
| Chrome Web Store | — | $5 one-time |
| **Total at launch** | | **$5 one-time** |

### When You'll Hit Free Tier Limits

| Users | Estimated monthly cost |
|-------|----------------------|
| 0–500 | $0/mo |
| 500–5,000 | $0–$10/mo |
| 5,000–50,000 | $10–$50/mo |
| 50,000+ | $50–$200/mo |

At 50,000 users you should be earning thousands in affiliate commissions. Costs scale proportionally but never outpace revenue.

---

## 22. Launch Checklist

### Pre-Launch

- [ ] Extension installed and working on your own Chrome
- [ ] Amazon PA API approved and returning live data
- [ ] Coupon scraper ran at least once (check Firestore for coupon data)
- [ ] Cashback data seeded in Firestore
- [ ] Firebase Functions deployed to production
- [ ] Chrome Web Store listing approved
- [ ] Privacy policy live at your domain
- [ ] Stripe subscription working end-to-end (test with test card)

### Launch Day

- [ ] Post on **Product Hunt** (best day: Tuesday 12:01 AM PT)
  - Title: "DealGhost — Auto-finds better prices and coupons while you shop"
  - Tagline: "Like Honey, but it checks prices too"
- [ ] Post on **Reddit r/chrome**: "I built a free extension that auto-applies coupons and finds cheaper prices"
- [ ] Post on **Reddit r/deals**: share a real screenshot of savings it found
- [ ] Post on **Reddit r/frugal**: focus on the savings angle
- [ ] Share on **Twitter/X**: video of the checkout animation saving money
- [ ] Share on **LinkedIn**: the building story

### First Month Goals

- [ ] 100 installs
- [ ] First affiliate commission earned
- [ ] Coupon scraper running reliably nightly
- [ ] 10 genuine user reviews on Chrome Web Store (ask early users)
- [ ] First Pro subscriber

---

*Built with Firebase + GitHub Actions + Chrome Extension APIs*
*Total infrastructure cost: $0/month + $5 one-time*
*Estimated time to first revenue: Day 1 (affiliate commissions)*
