import { useEffect, useState } from "react";
import useSWR from "swr";
import Container from "components/services/widget/container";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/stonks", fetcher, { refreshInterval: 300000 });
  const positions = data?.positions || [];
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
      <div className="flex items-center justify-between w-full px-2 py-2 text-xs">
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
    </Container>
  );
}
