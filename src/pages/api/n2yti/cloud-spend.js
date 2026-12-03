import { withAuth } from "utils/auth";

const PROM_URL = (process.env.PROMETHEUS_URL || "").replace(/\/+$/, "");

const PROVIDERS = [
  { key: "digitalocean", label: "DigitalOcean", metric: "cloud_cost_digitalocean_mtd_usd" },
  { key: "cloudflare", label: "Cloudflare", metric: "cloud_cost_cloudflare_mtd_usd" },
  { key: "wasabi", label: "Wasabi", metric: "cloud_cost_wasabi_mtd_usd" },
  { key: "azure", label: "Azure", metric: "cloud_cost_azure_mtd_usd" },
  { key: "gcp", label: "GCP", metric: "cloud_cost_gcp_mtd_usd" },
];

async function queryMetric(metric) {
  const url = `${PROM_URL}/api/v1/query?query=${encodeURIComponent(metric)}`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) return 0;
  const data = await resp.json();
  const val = data?.data?.result?.[0]?.value?.[1];
  return val ? parseFloat(val) : 0;
}

async function handler(req, res) {
  if (!PROM_URL) return res.status(200).json({});
  try {
    const breakdown = await Promise.all(
      PROVIDERS.map(async (p) => ({
        provider: p.label,
        usd: Number((await queryMetric(p.metric)).toFixed(2)),
      })),
    );
    const totalUsd = Number(breakdown.reduce((acc, item) => acc + item.usd, 0).toFixed(2));
    return res.status(200).json({ totalUsd, breakdown });
  } catch (err) {
    return res.status(500).json({ error: err.message, totalUsd: 0, breakdown: [] });
  }
}

export default withAuth(handler);
