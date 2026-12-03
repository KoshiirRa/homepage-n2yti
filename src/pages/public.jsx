import Head from "next/head";
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function PublicStatusPage() {
  const { data, isLoading } = useSWR("/api/public/status", fetcher, { refreshInterval: 30000 });
  const gameServers = data?.gameServers || [];
  const services = data?.services || [];

  return (
    <>
      <Head>
        <title>n2yti Game Servers &amp; Service Status</title>
      </Head>
      <main className="min-h-screen bg-slate-950 text-slate-100 px-6 py-10">
        <div className="max-w-3xl mx-auto space-y-8">
          <header className="border-b border-slate-800 pb-4">
            <h1 className="text-2xl font-bold tracking-tight">n2yti Game Servers &amp; Status</h1>
            <p className="text-sm text-slate-400 mt-1">
              Live read-only status for friends &amp; family. Refreshes automatically every 30s.
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Game Servers</h2>
            {isLoading ? (
              <div className="text-sm text-slate-400">Checking servers...</div>
            ) : gameServers.length === 0 ? (
              <div className="text-sm text-slate-400">No active game servers reported.</div>
            ) : (
              <div className="grid gap-3">
                {gameServers.map((s) => (
                  <div
                    key={s.name}
                    className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full ${
                          s.state === "online" ? "bg-emerald-500" : "bg-rose-500"
                        }`}
                      />
                      <span className="font-medium">{s.name}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      {s.connect && (
                        <code className="text-slate-300 bg-slate-800 px-2 py-0.5 rounded">{s.connect}</code>
                      )}
                      <span
                        className={`uppercase text-xs font-semibold ${
                          s.state === "online" ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {s.state}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {services.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Public Services</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {services.map((svc) => (
                  <a
                    key={svc.name}
                    href={svc.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between bg-slate-900 hover:bg-slate-800/80 border border-slate-800 rounded-lg px-4 py-3"
                  >
                    <span className="font-medium">{svc.name}</span>
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full ${
                        svc.status === "up" ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                    />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </>
  );
}
