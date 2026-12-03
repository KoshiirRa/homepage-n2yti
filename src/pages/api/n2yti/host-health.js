import { withAuth } from "utils/auth";

const PROM_URL = (process.env.PROMETHEUS_URL || "").replace(/\/+$/, "");

async function promQuery(query) {
  const url = `${PROM_URL}/api/v1/query?query=${encodeURIComponent(query)}`;
  const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) return [];
  const data = await resp.json();
  return data?.data?.result || [];
}

async function handler(req, res) {
  if (!PROM_URL) return res.status(200).json({});
  try {
    const [cpuRes, memRes, diskRes] = await Promise.all([
      promQuery('100 - (avg by (instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)'),
      promQuery("(1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100"),
      promQuery(
        '(1 - (node_filesystem_avail_bytes{mountpoint="/"} / node_filesystem_size_bytes{mountpoint="/"})) * 100',
      ),
    ]);

    const hosts = {};
    const ensure = (inst) => {
      const name = inst.split(":")[0];
      if (!hosts[name]) hosts[name] = { host: name, cpu: null, mem: null, disk: null };
      return hosts[name];
    };

    cpuRes.forEach((r) => {
      ensure(r.metric.instance).cpu = Math.round(parseFloat(r.value[1]));
    });
    memRes.forEach((r) => {
      ensure(r.metric.instance).mem = Math.round(parseFloat(r.value[1]));
    });
    diskRes.forEach((r) => {
      ensure(r.metric.instance).disk = Math.round(parseFloat(r.value[1]));
    });

    return res.status(200).json({ hosts: Object.values(hosts) });
  } catch (err) {
    return res.status(500).json({ error: err.message, hosts: [] });
  }
}

export default withAuth(handler);
