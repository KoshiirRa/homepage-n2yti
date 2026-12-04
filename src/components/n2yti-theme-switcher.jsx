import { useEffect, useState } from "react";
import N2ytiLcarsChrome from "components/n2yti-lcars-chrome";

const THEMES = [
  { id: "default", label: "Slate (Default)" },
  { id: "lcars-classic", label: "LCARS Classic" },
  { id: "lcars-voyager", label: "LCARS Voyager" },
  { id: "lcars-nemesis", label: "LCARS Nemesis Blue" },
  { id: "lcars-lower-decks", label: "LCARS Lower Decks" },
  { id: "lcars-lower-decks-padd", label: "LCARS Lower Decks PADD" },
  { id: "lcars-picard", label: "LCARS Picard" },
  { id: "neon", label: "Neon Cyberpunk" },
  { id: "dwarven-bard", label: "Dwarven Bard" },
];

export default function N2ytiThemeSwitcher() {
  const [theme, setTheme] = useState(() =>
    typeof window !== "undefined" ? window.localStorage.getItem("n2yti-theme") || "default" : "default",
  );

  useEffect(() => {
    window.localStorage.setItem("n2yti-theme", theme);
    if (theme === "default") {
      delete document.documentElement.dataset.n2ytiTheme;
    } else {
      document.documentElement.dataset.n2ytiTheme = theme;
    }
  }, [theme]);

  const isLcars = theme.startsWith("lcars-");

  return (
    <>
      <N2ytiLcarsChrome active={isLcars} />
      <div className="fixed bottom-3 right-3 z-50">
        <select
          aria-label="Dashboard Theme"
          value={theme}
          onChange={(e) => setTheme(e.target.value)}
          className="text-xs font-semibold rounded-full px-3 py-1.5 bg-slate-900/90 text-slate-100 border border-slate-700 shadow-lg backdrop-blur cursor-pointer focus:outline-none"
        >
          {THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              Theme: {t.label}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
