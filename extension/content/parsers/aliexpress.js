const aliexpressParser = {
  extract() {
    try {
      const idMatch = window.location.pathname.match(/\/item\/(\d+)\.html/);
      if (!idMatch) return null;

      const itemId = idMatch[1];
      const title = document.querySelector('[class*="product-title"]')?.textContent?.trim()
        || document.querySelector('h1')?.textContent?.trim();

      const priceEl = document.querySelector('[class*="product-price"]');
      const price = priceEl
        ? parseFloat(priceEl.textContent.replace(/[^0-9.]/g, ''))
        : null;

      return {
        site: 'aliexpress',
        productId: itemId,
        title,
        currentPrice: price,
        url: window.location.href,
        merchant: 'aliexpress'
      };
    } catch (e) {
      return null;
    }
  }
};
