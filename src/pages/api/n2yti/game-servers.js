import { withAuth } from "utils/auth";

export async function fetchGameServers() {
  const baseUrl = (process.env.PTERODACTYL_URL || "http://10.42.42.72").replace(/\/+$/, "");
  const apiKey = process.env.PTERODACTYL_API_KEY || "";
  if (!apiKey) return [];

  const resp = await fetch(`${baseUrl}/api/client`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) return [];
  const data = await resp.json();
  const list = data?.data || [];

  return Promise.all(
    list.map(async (item) => {
      const attr = item.attributes || {};
      const id = attr.identifier;
      let state = "offline";
      try {
        const resResp = await fetch(`${baseUrl}/api/client/servers/${id}/resources`, {
          headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
          signal: AbortSignal.timeout(5000),
        });
        if (resResp.ok) {
          const resData = await resResp.json();
          state = resData?.attributes?.current_state || "offline";
        }
      } catch {
        // keep offline
      }
      const alloc = attr.relationships?.allocations?.data?.[0]?.attributes || {};
      const address = alloc.ip_alias || alloc.ip || "";
      const port = alloc.port || "";
      return {
        id,
        name: attr.name || id,
        state,
        connect: address && port ? `${address}:${port}` : "",
      };
    }),
  );
}

async function handler(req, res) {
  try {
    const servers = await fetchGameServers();
    return res.status(200).json({ servers });
  } catch (err) {
    return res.status(500).json({ error: err.message, servers: [] });
  }
}

export default withAuth(handler);
