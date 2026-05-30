const amazonParser = {
  extract() {
    try {
      const asinMatch = window.location.pathname.match(/\/dp\/([A-Z0-9]{10})/);
      if (!asinMatch) return null;

      const asin = asinMatch[1];
      const title = document.getElementById('productTitle')?.textContent?.trim();
      const priceEl = document.querySelector('.a-price-whole');
      const fracEl = document.querySelector('.a-price-fraction');
      let price = null;
      if (priceEl) {
        const whole = priceEl.textContent.replace(/[^0-9]/g, '');
        const frac = fracEl?.textContent || '00';
        price = parseFloat(`${whole}.${frac}`);
      }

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
