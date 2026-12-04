import { useEffect, useState } from "react";

function randomCode(len = 4) {
  return String(Math.floor(Math.random() * 10 ** len)).padStart(len, "0");
}

function getStardate() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const day = Math.floor((now - start) / 86400000);
  return `${now.getFullYear() - 1923}${String(day).padStart(3, "0")}.${Math.floor((now.getHours() * 60 + now.getMinutes()) / 14.4)}`;
}

const RAIL_LABELS = ["47-ALPHA", "91-BETA", "04-GAMMA", "73-DELTA", "28-EPSLN", "61-ZETA"];

export default function N2ytiLcarsChrome({ active }) {
  const [codes, setCodes] = useState(["47204", "91844", "03882", "61905", "74110", "20938"]);
  const [sliders, setSliders] = useState([72, 48, 86, 61]);
  const [stardate, setStardate] = useState(() => getStardate());

  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => {
      setCodes((prev) => prev.map((c, idx) => (Math.random() > 0.55 ? randomCode(5) : c || String(idx))));
      setSliders((prev) => prev.map((v) => Math.max(15, Math.min(96, v + Math.round((Math.random() - 0.5) * 24)))));
      setStardate(getStardate());
    }, 2400);
    return () => clearInterval(timer);
  }, [active]);

  if (!active) return null;

  return (
    <>
      {/* Top LCARS Telemetry Strip */}
      <div className="lcars-bridge-top pointer-events-none fixed top-0 left-0 right-0 z-40 flex items-center h-8 px-2 gap-1.5 bg-black select-none">
        <div
          className="h-full px-4 rounded-tl-2xl rounded-bl-md flex items-center font-bold text-xs text-black tracking-widest shrink-0"
          style={{ backgroundColor: "var(--lcars-primary)" }}
        >
          LCARS 47-N2YTI
        </div>
        <div
          className="h-full px-3 flex items-center font-mono text-[11px] font-bold text-black shrink-0"
          style={{ backgroundColor: "var(--lcars-secondary)" }}
        >
          SD {stardate}
        </div>
        <div className="hidden md:flex items-center gap-1.5 h-full">
          <span className="lcars-blink-1 h-5 px-2.5 rounded-full flex items-center text-[10px] font-bold text-black">
            SUBSPACE {codes[0]}
          </span>
          <span className="lcars-blink-2 h-5 px-2.5 rounded-full flex items-center text-[10px] font-bold text-black">
            SENSORS {codes[1]}
          </span>
          <span className="lcars-blink-3 h-5 px-2.5 rounded-full flex items-center text-[10px] font-bold text-black">
            CORE {codes[2]}
          </span>
        </div>
        <div className="flex-1 h-4 rounded-r-full opacity-90" style={{ backgroundColor: "var(--lcars-accent)" }} />
        <div
          className="hidden sm:flex h-full px-3 rounded-full items-center font-mono text-[11px] font-bold text-black shrink-0"
          style={{ backgroundColor: "var(--lcars-primary)" }}
        >
          SYS-{codes[3]}
        </div>
      </div>

      {/* Left LCARS Console Rail (Blinky Bits + Animated Sliders + Numeric Readouts) */}
      <aside className="lcars-bridge-rail pointer-events-none hidden lg:flex fixed top-9 left-0 bottom-0 w-24 z-30 flex-col gap-1.5 p-1.5 bg-black select-none">
        {RAIL_LABELS.map((label, i) => (
          <div
            key={label}
            className={`px-2 py-1.5 rounded-l-xl rounded-r-sm text-right font-mono text-[10px] font-bold text-black ${
              i % 3 === 0 ? "lcars-blink-slow" : ""
            }`}
            style={{
              backgroundColor:
                i % 3 === 0 ? "var(--lcars-primary)" : i % 3 === 1 ? "var(--lcars-secondary)" : "var(--lcars-accent)",
            }}
          >
            <div>{codes[i]}</div>
            <div className="text-[8px] opacity-80">{label}</div>
          </div>
        ))}

        {/* Animated LCARS Sliders */}
        <div className="mt-2 flex flex-col gap-2 px-1 py-2 border-t-2 border-b-2 border-black bg-zinc-950 rounded">
          {["WRP", "SHD", "SNS", "AUX"].map((lbl, idx) => (
            <div key={lbl} className="flex flex-col gap-0.5">
              <div className="flex justify-between text-[9px] font-mono" style={{ color: "var(--lcars-text)" }}>
                <span>{lbl}</span>
                <span>{sliders[idx]}</span>
              </div>
              <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${sliders[idx]}%`,
                    backgroundColor: idx % 2 === 0 ? "var(--lcars-primary)" : "var(--lcars-accent)",
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Bottom LCARS Filler Elbow */}
        <div
          className="flex-1 rounded-bl-2xl rounded-tr-sm flex items-end justify-end p-1.5 font-mono text-[9px] font-bold text-black"
          style={{ backgroundColor: "var(--lcars-secondary)" }}
        >
          {codes[4]}
        </div>
      </aside>
    </>
  );
}
