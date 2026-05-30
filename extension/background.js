const FIREBASE_FUNCTION_URL = 'https://us-central1-dealghostpro.cloudfunctions.net';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CHECK_PRODUCT') {
    checkProduct(message.data).then(sendResponse);
    return true;
  }

  if (message.type === 'GET_CACHED_RESULT') {
    chrome.storage.session.get(message.key, (result) => {
      sendResponse(result[message.key] || null);
    });
    return true;
  }
});

async function checkProduct(productData) {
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
