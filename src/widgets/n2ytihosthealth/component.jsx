import Container from "components/services/widget/container";
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/host-health", fetcher, { refreshInterval: 30000 });
  const hosts = data?.hosts || [];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-1.5 w-full px-1 py-1 text-xs">
        {hosts.length === 0 ? (
          <div className="text-theme-500 dark:text-theme-400">Loading host telemetry...</div>
        ) : (
          hosts.map((h) => (
            <div
              key={h.host}
              className="flex items-center justify-between gap-2 bg-theme-200/50 dark:bg-theme-900/40 rounded px-2 py-1"
            >
              <span className="font-semibold truncate w-28">{h.host}</span>
              <span className="text-theme-600 dark:text-theme-300">CPU {h.cpu ?? "-"}%</span>
              <span className="text-theme-600 dark:text-theme-300">RAM {h.mem ?? "-"}%</span>
              <span className="text-theme-600 dark:text-theme-300">Disk {h.disk ?? "-"}%</span>
            </div>
          ))
        )}
      </div>
    </Container>
  );
}
