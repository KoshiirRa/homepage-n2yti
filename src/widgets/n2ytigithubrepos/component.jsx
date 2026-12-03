import Container from "components/services/widget/container";
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/github-repos", fetcher, { refreshInterval: 120000 });
  const repos = data?.repos || [];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-1 w-full px-1 py-1 text-xs max-h-96 overflow-y-auto">
        {repos.length === 0 ? (
          <div className="text-theme-500 dark:text-theme-400">No GitHub repositories loaded</div>
        ) : (
          repos.map((r) => (
            <a
              key={r.fullName}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 bg-theme-200/50 dark:bg-theme-900/40 hover:bg-theme-300/60 rounded px-2 py-1"
            >
              <div className="flex items-center gap-1.5 truncate">
                <span className="font-semibold truncate">{r.name}</span>
                {r.private && <span className="text-[10px] px-1 rounded bg-theme-500/20">private</span>}
              </div>
              <div className="flex items-center gap-2 shrink-0 text-theme-500 dark:text-theme-300">
                {r.language && <span>{r.language}</span>}
                <span>Issues: {r.openIssues}</span>
              </div>
            </a>
          ))
        )}
      </div>
    </Container>
  );
}
