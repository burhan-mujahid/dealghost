const walmartParser = {
  extract() {
    try {
      const idMatch = window.location.pathname.match(/\/ip\/[^/]+\/(\d+)/);
      if (!idMatch) return null;

      const itemId = idMatch[1];
      const title = document.querySelector('[itemprop="name"]')?.textContent?.trim()
        || document.querySelector('h1')?.textContent?.trim();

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
