import Container from "components/services/widget/container";
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/alerts", fetcher, { refreshInterval: 30000 });
  const alerts = data?.alerts || [];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-1 w-full px-1 py-1 text-xs">
        {alerts.length === 0 ? (
          <div className="text-emerald-500 font-semibold px-1">All systems nominal (0 active alerts)</div>
        ) : (
          alerts.map((a, idx) => (
            <div
              key={`${a.name}-${idx}`}
              className="flex items-center justify-between bg-rose-500/15 rounded px-2 py-1"
            >
              <span className="font-semibold text-rose-400 truncate">{a.name}</span>
              <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-rose-500/30">{a.severity}</span>
            </div>
          ))
        )}
      </div>
    </Container>
  );
}
