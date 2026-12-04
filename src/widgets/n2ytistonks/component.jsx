import { useState } from "react";
import useSWR from "swr";
import Container from "components/services/widget/container";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/stonks", fetcher, { refreshInterval: 300000 });
  const [blurred, setBlurred] = useState(true);
  const positions = data?.positions || [];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-1.5 w-full px-1 py-1 text-xs">
        <div className="flex items-center justify-between px-1 pb-1">
          <span className="font-semibold opacity-80">{positions.length} Positions</span>
          <button
            type="button"
            onClick={() => setBlurred((b) => !b)}
            className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-theme-300/60 dark:bg-theme-800 hover:opacity-80 cursor-pointer"
          >
            {blurred ? "Reveal Positions" : "Blur Positions"}
          </button>
        </div>

        {positions.length === 0 ? (
          <div className="text-theme-500 dark:text-theme-400 px-1">
            Awaiting SimpleFIN connection (SIMPLEFIN_ACCESS_URL)
          </div>
        ) : (
          <div className="flex flex-col gap-1 max-h-96 overflow-y-auto">
            {positions.map((p) => (
              <div
                key={p.symbol}
                className="flex items-center justify-between gap-2 bg-theme-200/50 dark:bg-theme-900/40 rounded px-2 py-1"
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold w-14">{p.symbol}</span>
                  <span className="font-mono">${p.price.toFixed(2)}</span>
                  {p.changePct !== null && (
                    <span
                      className={`font-mono text-[10px] ${p.changePct >= 0 ? "text-emerald-400" : "text-rose-400"}`}
                    >
                      {p.changePct >= 0 ? "+" : ""}
                      {p.changePct.toFixed(2)}%
                    </span>
                  )}
                </div>
                <div className={`flex items-center gap-3 font-mono transition ${blurred ? "blur-sm select-none" : ""}`}>
                  <span>{p.shares} sh</span>
                  <span className="font-semibold">${p.marketValue.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Container>
  );
}
