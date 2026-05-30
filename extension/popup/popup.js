document.addEventListener('DOMContentLoaded', async () => {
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
  chrome.runtime.sendMessage({ type: 'TRACK_CLICK', data: { type, value } });
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
