import { withAuth } from "utils/auth";

const REPO = process.env.GH_HOMELAB_REPO || "KoshiirRa/Homelab";

async function handler(req, res) {
  const token = process.env.GH_TOKEN || "";
  if (!token) return res.status(200).json({ issues: [] });

  try {
    const resp = await fetch(
      `https://api.github.com/repos/${REPO}/issues?state=open&per_page=6&sort=updated`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "homepage-n2yti/1.0",
        },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!resp.ok) return res.status(200).json({ issues: [] });
    const raw = await resp.json();
    const issues = (Array.isArray(raw) ? raw : [])
      .filter((i) => !i.pull_request)
      .slice(0, 5)
      .map((i) => ({
        number: i.number,
        title: i.title,
        url: i.html_url,
        labels: (i.labels || []).map((l) => l.name),
      }));
    return res.status(200).json({ issues });
  } catch (err) {
    return res.status(200).json({ issues: [], error: err.message });
  }
}

export default withAuth(handler);
