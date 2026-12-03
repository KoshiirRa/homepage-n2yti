import Container from "components/services/widget/container";
import useSWR from "swr";

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function Component({ service }) {
  const { data } = useSWR("/api/n2yti/roadmap", fetcher, { refreshInterval: 120000 });
  const issues = data?.issues || [];

  return (
    <Container service={service}>
      <div className="flex flex-col gap-1 w-full px-1 py-1 text-xs">
        {issues.length === 0 ? (
          <div className="text-theme-500 dark:text-theme-400">No open roadmap items</div>
        ) : (
          issues.map((i) => (
            <a
              key={i.number}
              href={i.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 bg-theme-200/50 dark:bg-theme-900/40 hover:bg-theme-300/60 rounded px-2 py-1"
            >
              <span className="truncate">
                #{i.number} {i.title}
              </span>
            </a>
          ))
        )}
      </div>
    </Container>
  );
}
