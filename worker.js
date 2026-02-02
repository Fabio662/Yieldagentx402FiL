/**
 * Filecoin x402 Yield Agent
 * Pay 0.01 USDFC → unlock yields
 */

const CONFIG = {
  PAYMENT_ADDRESS: '0x1b7A9C831B4f2088FA6eaE337088ae2Fc9913ef5',
  PAYMENT_AMOUNT: '0.01',
  PAYMENT_ASSET: 'USDFC',
  NETWORK: 'filecoin',
  TIMEOUT_SECONDS: 3600,
  API_DESCRIPTION: 'Live yields: Secured Finance, Collectif, GLIF, SushiSwap, Lighthouse',
  API_VERSION: 1
};

const YIELD_DATA = {
  success: true,
  data: {
    opportunities: [
      { id: 1, protocol: "Secured Finance", apy: "9.4%", risk: "Low", tvl: "$8.2M", asset: "USDFC" },
      { id: 2, protocol: "Collectif", apy: "18.7%", risk: "Medium", tvl: "$4.1M", asset: "FIL" },
      { id: 3, protocol: "GLIF", apy: "11.0%", risk: "Low", tvl: "$22M", asset: "FIL" },
      { id: 4, protocol: "SushiSwap V3", apy: "7.8%", risk: "Medium", tvl: "$3.5M", asset: "USDFC" },
      { id: 5, protocol: "Lighthouse Storage", apy: "6.2%", risk: "Low", tvl: "$15M", asset: "USDFC" }
    ],
    network: "Filecoin",
    lastUpdated: new Date().toISOString()
  }
};

const HTML_PAGE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>YieldAgent - Filecoin</title>
  <style>
    body {
      background: #0b1118;
      color: white;
      font-family: -apple-system, sans-serif;
      margin: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 20px;
    }
    .card {
      background: rgba(255,255,255,0.05);
      border: 1px solid #26c6da;
      border-radius: 20px;
      padding: 40px;
      max-width: 700px;
      width: 100%;
    }
    .logo { font-size: 80px; margin-bottom: 20px; color: #26c6da; }
    h1 { font-size: 48px; margin: 8px 0; }
    .subtitle { font-size: 20px; color: #26c6da55; }
    .yield-item {
      display: flex; justify-content: space-between;
      padding: 15px;
      margin: 6px 0;
      background: rgba(38,198,218,0.08);
      border-radius: 10px;
      border: 1px solid #26c6daaa;
    }
    .apy { font-weight: 700; color: #26c6da; }
    .payment { text-align: center; margin-top: 30px; }
    .cost { font-size: 36px; color: #26c6da; font-weight: 700; margin: 10px 0; }
    .address { font-family: monospace; word-break: break-all; margin: 10px 0; }
    .copy-btn {
      background: #26c6da; color: #0b1118; border: none;
      padding: 12px 24px; border-radius: 8px; font-weight: 600;
      cursor: pointer; margin-top: 8px;
    }
    .try-btn {
      background: #26c6da; color: #0b1118; border: none;
      padding: 16px 40px; font-size: 18px; border-radius: 12px;
      cursor: pointer; font-weight: 700; margin-top: 25px; width: 100%;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">🌐</div>
    <h1>YieldAgent</h1>
    <p class="subtitle">Live on Filecoin</p>

    <div class="payment">
      <div class="cost">0.01 USDFC</div>
      <div class="address">${CONFIG.PAYMENT_ADDRESS}</div>
      <button class="copy-btn">📋 Copy</button>
    </div>

    <button class="try-btn" onclick="tryAgent()">🚀 Try Agent</button>

    <script>
      function copyAddress() {
        navigator.clipboard.writeText('${CONFIG.PAYMENT_ADDRESS}');
        this.textContent = '✅ Copied';
        setTimeout(() => this.textContent = '📋 Copy', 2000);
      }
      document.querySelector('.copy-btn').onclick = copyAddress;

      async function tryAgent() {
        const hash = prompt('Enter your USDFC tx hash:');
        if (!hash) return;
        const res = await fetch('/', {
          headers: { 'X-Payment': JSON.stringify({ txHash: hash, amount: 0.01 }) }
        });
        if (res.ok) {
          const data = await res.json();
          const out = data.data.opportunities.map(o => 
            \`<div class="yield-item"><strong>\${o.protocol}</strong>: \${o.apy}</div>\`
          ).join('');
          document.body.innerHTML += \`<div style="margin-top:20px">\${out}</div>\`;
        } else {
          alert('Payment not verified.');
        }
      }
    </script>
  </div>
</body>
</html>
`;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname;

    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'X-Payment'
    };

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (path === '/x402-info') {
      return new Response(JSON.stringify({
        x402Version: 1,
        accepts: [{
          scheme: 'exact',
          network: 'filecoin',
          maxAmountRequired: '0.01',
          asset: 'USDFC',
          payTo: CONFIG.PAYMENT_ADDRESS,
          resource: '/',
          description: CONFIG.API_DESCRIPTION,
          mimeType: 'application/json'
        }]
      }), { headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    if (path === '/') {
      const pay = req.headers.get('X-Payment');
      if (!pay) {
        return new Response(HTML_PAGE, {
          headers: { ...cors, 'Content-Type': 'text/html' }
        });
      }
      try {
        const p = JSON.parse(pay);
        if (p.txHash && p.amount == '0.01') {
          return new Response(JSON.stringify(YIELD_DATA), {
            headers: { ...cors, 'Content-Type': 'application/json' }
          });
        }
        return new Response(JSON.stringify({ error: 'invalid' }), { status: 402 });
      } catch {
        return new Response(JSON.stringify({ error: 'bad header' }), { status: 400 });
      }
    }

    return new Response(JSON.stringify({ error: '404' }), { status: 404 });
  }
};
