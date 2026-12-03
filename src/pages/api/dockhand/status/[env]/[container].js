import { withAuth } from "utils/auth";
import { getDockhandContainerStatus } from "utils/config/dockhand-helpers";

async function handler(req, res) {
  const { env, container } = req.query;
  const status = await getDockhandContainerStatus(env, container);
  return res.status(200).json(status);
}

export default withAuth(handler);
