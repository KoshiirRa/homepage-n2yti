import { withAuth } from "utils/auth";

const AM_URL = (process.env.ALERTMANAGER_URL || "").replace(/\/+$/, "");

async function handler(req, res) {
  if (!AM_URL) return res.status(200).json({ alerts: [] });
  try {
    const resp = await fetch(`${AM_URL}/api/v2/alerts?active=true&silenced=false`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!resp.ok) return res.status(200).json({ alerts: [] });
    const raw = await resp.json();
    const alerts = (Array.isArray(raw) ? raw : []).slice(0, 8).map((a) => ({
      name: a.labels?.alertname || "Alert",
      severity: a.labels?.severity || "warning",
      summary: a.annotations?.summary || a.annotations?.description || "",
      startsAt: a.startsAt,
    }));
    return res.status(200).json({ alerts });
  } catch (err) {
    return res.status(200).json({ alerts: [], error: err.message });
  }
}

export default withAuth(handler);
