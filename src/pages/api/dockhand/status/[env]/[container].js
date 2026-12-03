import { withAuth } from "utils/auth";
import { getDockhandContainerStatus } from "utils/config/dockhand-helpers";

async function handler(req, res) {
  const { env, container } = req.query;
  const status = await getDockhandContainerStatus(env, container);
  const isUp = String(status.state || "").toLowerCase() === "running";
  return res.status(isUp ? 200 : 503).json(status);
}

export default withAuth(handler);
