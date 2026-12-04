import { useEffect, useState } from "react";
import useSWR from "swr";
import Container from "components/services/widget/container";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/stonks", fetcher, { refreshInterval: 300000 });
  const positions = data?.positions || [];
  const accounts = data?.accounts || [];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (positions.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % positions.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [positions.length]);

  const active = positions[index % (positions.length || 1)];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-2 w-full px-2 py-2 text-xs">
        <div className="flex items-center justify-between">
          {!active ? (
            <span className="text-theme-500 dark:text-theme-400">
              Awaiting SimpleFIN connection (SIMPLEFIN_ACCESS_URL)
            </span>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full font-bold tracking-wider bg-theme-300/60 dark:bg-theme-800">
                  {active.symbol}
                </span>
                <span className="font-mono text-sm font-bold">${active.price.toFixed(2)}</span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                {active.changePct !== null && (
                  <span className={active.changePct >= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {active.changePct >= 0 ? "+" : ""}
                    {active.changePct.toFixed(2)}%
                  </span>
                )}
                <span className="text-[10px] opacity-60">
                  {index + 1}/{positions.length}
                </span>
              </div>
            </>
          )}
        </div>

        {accounts.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-theme-500/20">
            {accounts.map((a) => (
              <div
                key={a.name}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-theme-200/40 dark:bg-theme-900/50 text-[11px]"
              >
                <span className="truncate max-w-[140px] opacity-85">{a.name}</span>
                {a.changePct !== null && (
                  <span className={`font-mono font-bold ${a.changePct >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {a.changePct >= 0 ? "▲ +" : "▼ "}
                    {a.changePct.toFixed(2)}%
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
