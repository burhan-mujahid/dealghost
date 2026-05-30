const noonParser = {
  extract() {
    try {
      const pathParts = window.location.pathname.split('/');
      const pIndex = pathParts.indexOf('p');
      const productSlug = pIndex !== -1 ? pathParts[pIndex + 1] : null;
      if (!productSlug) return null;

      const title = document.querySelector('[class*="product-title"]')?.textContent?.trim()
        || document.querySelector('h1')?.textContent?.trim();

      const priceEl = document.querySelector('[class*="price"], [class*="Price"]');
      const price = priceEl
        ? parseFloat(priceEl.textContent.replace(/[^0-9.]/g, ''))
        : null;

      return {
        site: 'noon',
        productId: productSlug,
        title,
        currentPrice: price,
        url: window.location.href,
        merchant: 'noon'
      };
    } catch (e) {
      return null;
    }
  }
};
