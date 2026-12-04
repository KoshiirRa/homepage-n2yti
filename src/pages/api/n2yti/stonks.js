import { withAuth } from "utils/auth";

const SIMPLEFIN_TTL_MS = 30 * 60 * 1000;
const QUOTE_TTL_MS = 5 * 60 * 1000;

let holdingsCache = { timestamp: 0, items: [], rawAccounts: [] };
let quotesCache = { timestamp: 0, map: {} };

async function fetchSimpleFinData() {
  const accessUrl = (process.env.SIMPLEFIN_ACCESS_URL || "").trim().replace(/\/+$/, "");
  if (!accessUrl) return { items: [], rawAccounts: [] };

  const now = Date.now();
  if (holdingsCache.items.length > 0 && now - holdingsCache.timestamp < SIMPLEFIN_TTL_MS) {
    return { items: holdingsCache.items, rawAccounts: holdingsCache.rawAccounts };
  }

  try {
    const parsed = new URL(`${accessUrl}/accounts`);
    const auth =
      parsed.username || parsed.password
        ? `Basic ${Buffer.from(`${decodeURIComponent(parsed.username)}:${decodeURIComponent(parsed.password)}`).toString("base64")}`
        : null;
    parsed.username = "";
    parsed.password = "";

    const headers = { Accept: "application/json" };
    if (auth) headers.Authorization = auth;

    const resp = await fetch(parsed.toString(), { headers, signal: AbortSignal.timeout(15000) });
    if (!resp.ok) return { items: holdingsCache.items, rawAccounts: holdingsCache.rawAccounts };
    const data = await resp.json();

    const bySymbol = new Map();
    const rawAccounts = [];

    for (const acct of data?.accounts || []) {
      const acctHoldings = [];
      for (const h of acct?.holdings || []) {
        const sym = String(h.symbol || "")
          .trim()
          .toUpperCase();
        if (!sym) continue;
        const shares = parseFloat(h.shares) || 0;
        const marketValue = parseFloat(h.market_value) || 0;
        const costBasis = parseFloat(h.cost_basis) || 0;
        acctHoldings.push({ symbol: sym, marketValue });

        const existing = bySymbol.get(sym) || { symbol: sym, shares: 0, marketValue: 0, costBasis: 0 };
        existing.shares += shares;
        existing.marketValue += marketValue;
        existing.costBasis += costBasis;
        bySymbol.set(sym, existing);
      }
      if (acctHoldings.length > 0) {
        rawAccounts.push({
          name: acct.name || acct.org?.name || "Account",
          holdings: acctHoldings,
        });
      }
    }

    const items = Array.from(bySymbol.values())
      .map((item) => ({
        ...item,
        unitPrice: item.shares > 0 ? item.marketValue / item.shares : 0,
      }))
      .sort((a, b) => a.symbol.localeCompare(b.symbol));

    holdingsCache = { timestamp: now, items, rawAccounts };
    return { items, rawAccounts };
  } catch (err) {
    console.error(`SimpleFIN fetch failed: ${err.message}`);
    return { items: holdingsCache.items, rawAccounts: holdingsCache.rawAccounts };
  }
}

async function fetchLiveQuotes(symbols) {
  if (!symbols.length) return {};
  const now = Date.now();
  if (Object.keys(quotesCache.map).length > 0 && now - quotesCache.timestamp < QUOTE_TTL_MS) {
    return quotesCache.map;
  }

  const map = {};
  await Promise.all(
    symbols.slice(0, 50).map(async (sym) => {
      try {
        const resp = await fetch(
          `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=1d`,
          {
            headers: { "User-Agent": "homepage-n2yti/1.0" },
            signal: AbortSignal.timeout(6000),
          },
        );
        if (!resp.ok) return;
        const data = await resp.json();
        const meta = data?.chart?.result?.[0]?.meta;
        if (meta?.regularMarketPrice) {
          const price = Number(meta.regularMarketPrice);
          const prev = Number(meta.chartPreviousClose || meta.previousClose || price);
          const changePct = prev > 0 ? ((price - prev) / prev) * 100 : 0;
          map[sym] = { price, changePct };
        }
      } catch {
        // fallback to SimpleFIN unitPrice
      }
    }),
  );

  quotesCache = { timestamp: now, map };
  return map;
}

async function handler(req, res) {
  const { items: holdings, rawAccounts } = await fetchSimpleFinData();
  const quotes = await fetchLiveQuotes(holdings.map((h) => h.symbol));

  const positions = holdings.map((h) => {
    const q = quotes[h.symbol];
    return {
      symbol: h.symbol,
      price: Number((q?.price ?? h.unitPrice).toFixed(2)),
      changePct: q ? Number(q.changePct.toFixed(2)) : null,
      shares: Number(h.shares.toFixed(4)),
      marketValue: Number(h.marketValue.toFixed(2)),
    };
  });

  const accounts = rawAccounts.map((acct) => {
    let weightedSum = 0;
    let totalWeight = 0;
    for (const h of acct.holdings) {
      const q = quotes[h.symbol];
      if (q && h.marketValue > 0) {
        weightedSum += h.marketValue * q.changePct;
        totalWeight += h.marketValue;
      }
    }
    return {
      name: acct.name,
      changePct: totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(2)) : null,
    };
  });

  return res.status(200).json({ positions, accounts });
}

export default withAuth(handler);
