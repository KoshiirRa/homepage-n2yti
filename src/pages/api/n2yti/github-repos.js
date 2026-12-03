import { withAuth } from "utils/auth";

async function handler(req, res) {
  const token = process.env.GH_TOKEN || "";
  if (!token) return res.status(200).json({ repos: [] });

  try {
    const resp = await fetch("https://api.github.com/user/repos?sort=pushed&per_page=20&affiliation=owner", {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "homepage-n2yti/1.0",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return res.status(200).json({ repos: [] });
    const raw = await resp.json();
    const repos = (Array.isArray(raw) ? raw : []).map((r) => ({
      name: r.name,
      fullName: r.full_name,
      url: r.html_url,
      private: r.private,
      openIssues: r.open_issues_count,
      stars: r.stargazers_count,
      language: r.language || "",
      pushedAt: r.pushed_at,
    }));
    return res.status(200).json({ repos });
  } catch (err) {
    return res.status(200).json({ repos: [], error: err.message });
  }
}

export default withAuth(handler);
