const ebayParser = {
  extract() {
    try {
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
