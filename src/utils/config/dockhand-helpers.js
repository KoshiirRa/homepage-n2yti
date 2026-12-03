import { promises as fs } from "fs";
import path from "path";

import { CONF_DIR } from "utils/config/config";
import { loadYaml } from "utils/config/yaml";

const CACHE_TTL_MS = parseInt(process.env.DOCKHAND_CACHE_TTL_MS || "60000", 10);

const NOISE_PATTERNS = [
  /postgres/i,
  /mariadb/i,
  /mysql/i,
  /redis/i,
  /valkey/i,
  /promtail/i,
  /exporter/i,
  /cadvisor/i,
  /gotenberg/i,
  /sidekiq/i,
  /worker/i,
  /broker/i,
  /updater/i,
  /daemon/i,
  /hawser/i,
  /newt/i,
  /flaresolverr/i,
  /byparr/i,
  /mwoffliner/i,
];

let inFlight = null;

let cache = {
  timestamp: 0,
  groups: null,
  statusMap: new Map(),
};

export function clearDockhandCache() {
  inFlight = null;
  cache = { timestamp: 0, groups: null, statusMap: new Map() };
}

async function loadDockhandOverrides() {
  try {
    const raw = await fs.readFile(path.join(CONF_DIR, "dockhand-overrides.yaml"), "utf8");
    const parsed = loadYaml(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function getDockhandConfig() {
  const url = (process.env.DOCKHAND_URL || "").replace(/\/+$/, "");
  const apiKey = process.env.DOCKHAND_API_KEY || "";
  return { url, apiKey };
}

async function fetchDockhandJson(baseUrl, apiKey, endpoint) {
  const url = `${baseUrl}/${endpoint.replace(/^\/+/, "")}`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
      "User-Agent": "homepage-n2yti/1.0",
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) {
    throw new Error(`Dockhand API ${endpoint} returned ${resp.status}`);
  }
  return resp.json();
}

export function extractProxyUrl(labels = {}) {
  for (const val of Object.values(labels)) {
    if (typeof val !== "string") continue;
    const match = val.match(/Host\(`([^`]+)`\)|Host\("([^"]+)"\)/);
    if (match) {
      const domain = match[1] || match[2];
      if (domain) return `https://${domain}`;
    }
  }
  return null;
}

export function extractFirstPublicPort(ports) {
  if (!ports) return null;
  if (Array.isArray(ports)) {
    for (const p of ports) {
      if (p && typeof p === "object") {
        const pub = p.PublicPort || p.publicPort;
        if (pub) return pub;
      }
    }
  }
  return null;
}

export function isNoiseContainer(name, image, labels = {}) {
  if (labels["homepage.enable"] === "true") return false;
  if (labels["homepage.ignore"] === "true") return true;
  const target = `${name} ${image}`;
  return NOISE_PATTERNS.some((re) => re.test(target));
}

export function mapContainerToService(container, envName, envHost, overrides = {}) {
  const rawNames = container.Names || container.names || [container.name || "unknown"];
  const rawName = (rawNames[0] || "unknown").replace(/^\/+/, "");
  const image = container.Image || container.image || "";
  const labels = container.Labels || container.labels || {};

  if (isNoiseContainer(rawName, image, labels)) {
    return null;
  }

  const state = (container.State || container.state || "unknown").toLowerCase();
  const status = container.Status || container.status || state;
  const proxyUrl = extractProxyUrl(labels);
  const publicPort = extractFirstPublicPort(container.Ports || container.ports);
  const fallbackHref = publicPort && envHost ? `http://${envHost}:${publicPort}` : null;
  const href = labels["homepage.href"] || proxyUrl || fallbackHref;

  if (!href && labels["homepage.enable"] !== "true") {
    return null;
  }

  const ov = overrides[rawName] || overrides[rawName.toLowerCase()] || {};
  if (ov.ignore === true) return null;

  const finalHref = ov.href || href;
  const displayName =
    ov.name || labels["homepage.name"] || rawName.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const groupName = ov.group || labels["homepage.group"] || envName || "Homelab";
  const weight = labels["homepage.weight"] ? parseInt(labels["homepage.weight"], 10) : 500;

  const statusEndpoint = `http://127.0.0.1:${process.env.PORT || 3000}/api/dockhand/status/${encodeURIComponent(envName)}/${encodeURIComponent(rawName)}`;

  return {
    groupName,
    service: {
      name: displayName,
      href: finalHref || "#",
      description: labels["homepage.description"] || `${envName} (${state})`,
      icon: ov.icon || labels["homepage.icon"] || rawName.toLowerCase().replace(/[^a-z0-9-]/g, ""),
      siteMonitor: labels["homepage.siteMonitor"] || statusEndpoint,
      weight,
      type: "service",
      dockhand: {
        env: envName,
        container: rawName,
        state,
        status,
      },
    },
  };
}

export async function servicesFromDockhand() {
  const { url, apiKey } = getDockhandConfig();
  if (!url || !apiKey) {
    return [];
  }

  const now = Date.now();
  if (cache.groups && now - cache.timestamp < CACHE_TTL_MS) {
    return cache.groups;
  }

  if (inFlight) {
    return inFlight;
  }

  inFlight = (async () => {
    try {
      const [envsRaw, overrides] = await Promise.all([
        fetchDockhandJson(url, apiKey, "/api/environments"),
        loadDockhandOverrides(),
      ]);
      const envs = Array.isArray(envsRaw) ? envsRaw : envsRaw?.environments || envsRaw?.data || [];

      const groupMap = new Map();
      const newStatusMap = new Map();

      await Promise.all(
        envs.map(async (env) => {
          const envId = env.id ?? env.Id ?? env.name;
          const envName = env.name || env.Name || String(envId);
          const envHost = env.host || env.ip || env.address || "";
          try {
            const containersRaw = await fetchDockhandJson(
              url,
              apiKey,
              `/api/containers?env=${encodeURIComponent(envId)}`,
            );
            const containers = Array.isArray(containersRaw)
              ? containersRaw
              : containersRaw?.containers || containersRaw?.data || [];

            for (const c of containers) {
              const rawNames = c.Names || c.names || [c.name || "unknown"];
              const rawName = (rawNames[0] || "unknown").replace(/^\/+/, "");
              newStatusMap.set(`${envName}/${rawName}`, {
                state: c.State || c.state || "unknown",
                status: c.Status || c.status || "",
              });

              const mapped = mapContainerToService(c, envName, envHost, overrides);
              if (!mapped) continue;

              if (!groupMap.has(mapped.groupName)) {
                groupMap.set(mapped.groupName, {
                  name: mapped.groupName,
                  type: "group",
                  services: [],
                  groups: [],
                });
              }
              groupMap.get(mapped.groupName).services.push(mapped.service);
            }
          } catch (err) {
            console.warn(`Failed to fetch containers for Dockhand env ${envName}: ${err.message}`);
          }
        }),
      );

      const groups = Array.from(groupMap.values());
      cache = { timestamp: now, groups, statusMap: newStatusMap };
      return groups;
    } catch (err) {
      console.error(`Dockhand discovery failed: ${err.message}`);
      return cache.groups || [];
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

export async function getDockhandContainerStatus(envName, containerName) {
  await servicesFromDockhand();
  return cache.statusMap.get(`${envName}/${containerName}`) || { state: "unknown", status: "not found" };
}
