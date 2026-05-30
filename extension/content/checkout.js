(async () => {
  const merchant = detectMerchant(window.location.hostname);
  if (!merchant) return;

  await waitForElement('[data-testid="coupon-input"], #coupon, input[name="couponCode"]', 5000);

  const coupons = await fetchCoupons(merchant);
  if (!coupons || coupons.length === 0) return;

  showCouponOverlay(coupons.length);

  let bestResult = null;

  for (const coupon of coupons.slice(0, 10)) {
    updateOverlay(`Trying ${coupon.code}...`);
    const result = await tryCoupon(merchant, coupon.code);

    if (result.success) {
      bestResult = { code: coupon.code, savings: result.savings };
      break;
    }

    await sleep(800);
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
      `https://us-central1-dealghostpro.cloudfunctions.net/getCoupons?merchant=${merchant}`
    );
    const data = await response.json();
    return data.codes || [];
  } catch {
    return [];
  }
}

async function tryCoupon(merchant, code) {
  const appliers = {
    amazon: applyAmazonCoupon,
    walmart: applyWalmartCoupon,
  };

  const applier = appliers[merchant];
  if (!applier) return { success: false };

  return applier(code);
}

async function applyAmazonCoupon(code) {
  const input = document.querySelector('#couponCode, input[name="coupon"]');
  const button = document.querySelector('#couponSubmit, button[type="submit"]');

  if (!input || !button) return { success: false };

  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.value = code;
  input.dispatchEvent(new Event('input', { bubbles: true }));

  await sleep(300);
  button.click();

  await sleep(2000);

  const savingsEl = document.querySelector('.a-color-success, [data-testid="coupon-savings"]');
  if (savingsEl && savingsEl.textContent.includes('-$')) {
    const savings = parseFloat(savingsEl.textContent.replace(/[^0-9.]/g, ''));
    return { success: true, savings };
  }

  return { success: false };
}

async function applyWalmartCoupon(code) {
  // Walmart checkout coupon application — placeholder
  const input = document.querySelector('input[data-automation-id="coupon-code-input"], input[name="promoCode"]');
  const button = document.querySelector('button[data-automation-id="apply-coupon-btn"], button:has(svg)');

  if (!input || !button) return { success: false };

  input.value = code;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(300);
  button.click();
  await sleep(2000);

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
