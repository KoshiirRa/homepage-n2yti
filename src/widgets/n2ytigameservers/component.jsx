import Container from "components/services/widget/container";
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/game-servers", fetcher, { refreshInterval: 30000 });
  const servers = data?.servers || [];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-1.5 w-full px-1 py-1 text-xs">
        {servers.length === 0 ? (
          <div className="text-theme-500 dark:text-theme-400">No active game servers</div>
        ) : (
          servers.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between bg-theme-200/50 dark:bg-theme-900/40 rounded px-2 py-1"
            >
              <div className="flex items-center gap-1.5 truncate">
                <span
                  className={`inline-block w-2 h-2 rounded-full ${s.state === "running" ? "bg-emerald-500" : "bg-rose-500"}`}
                />
                <span className="font-semibold truncate">{s.name}</span>
              </div>
              <span className="font-mono text-theme-500 dark:text-theme-300">{s.connect || s.state}</span>
            </div>
          ))
        )}
      </div>
    </Container>
  );
}
