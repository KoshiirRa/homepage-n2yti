import Container from "components/services/widget/container";
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/cloud-spend", fetcher, { refreshInterval: 60000 });
  const breakdown = data?.breakdown || [];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-1.5 w-full px-1 py-1 text-xs">
        <div className="flex items-center justify-between font-bold text-sm px-1">
          <span>MTD Cloud Burn</span>
          <span className="text-emerald-500">${(data?.totalUsd ?? 0).toFixed(2)}</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          {breakdown.map((b) => (
            <div
              key={b.provider}
              className="flex justify-between bg-theme-200/50 dark:bg-theme-900/40 rounded px-2 py-0.5"
            >
              <span>{b.provider}</span>
              <span className="font-mono">${b.usd.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}
