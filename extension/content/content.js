(async () => {
  const parser = getParser(window.location.hostname);
  if (!parser) return;

  const productData = parser.extract();
  if (!productData || !productData.productId) return;

  showLoadingBadge();

  const result = await chrome.runtime.sendMessage({
    type: 'CHECK_PRODUCT',
    data: productData
  });

  if (!result) {
    hideLoadingBadge();
    return;
  }

  showResultsBadge(result);
  chrome.storage.session.set({ currentProduct: { productData, result } });
})();

function getParser(hostname) {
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
