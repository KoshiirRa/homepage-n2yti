import { promises as fs } from "fs";
import path from "path";

import { fetchGameServers } from "pages/api/n2yti/game-servers";
import { withAuth } from "utils/auth";
import { CONF_DIR } from "utils/config/config";
import { loadYaml } from "utils/config/yaml";

const PRIVATE_IP_RE = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/;

function sanitizeConnect(connect) {
  if (!connect) return "";
  const host = connect.split(":")[0];
  if (PRIVATE_IP_RE.test(host)) return "";
  return connect;
}

async function checkUrl(url) {
  try {
    const resp = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
    return resp.ok || resp.status < 500 ? "up" : "down";
  } catch {
    return "down";
  }
}

async function handler(req, res) {
  let publicServices = [];
  try {
    const raw = await fs.readFile(path.join(CONF_DIR, "public.yaml"), "utf8");
    const parsed = loadYaml(raw);
    const list = Array.isArray(parsed?.services) ? parsed.services : [];
    publicServices = await Promise.all(
      list.map(async (s) => ({
        name: s.name,
        href: s.href,
        status: s.href ? await checkUrl(s.href) : "unknown",
      })),
    );
  } catch {
    // public.yaml is optional
  }

  let gameServers = [];
  try {
    const rawServers = await fetchGameServers();
    gameServers = rawServers.map((s) => ({
      name: s.name,
      state: s.state === "running" ? "online" : "offline",
      connect: sanitizeConnect(s.connect),
    }));
  } catch {
    gameServers = [];
  }

  res.setHeader("Cache-Control", "s-maxage=30, stale-while-revalidate=60");
  return res.status(200).json({
    updatedAt: new Date().toISOString(),
    gameServers,
    services: publicServices,
  });
}

export default withAuth(handler);
