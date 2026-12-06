import { useState } from 'react';

export default function HistoryPage({
  items,
  onReload,
  onDelete,
  onClear,
  onOpenChecker,
  isSignedIn,
  dontSaveScans,
  retentionDays,
}) {
  const [riskFilter, setRiskFilter] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = (items || []).filter((item) => {
    if (riskFilter === 'risky' && item.score < 30) return false;
    if (riskFilter === 'safe' && item.score >= 30) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        item.fullText.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.tabLabel.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <section aria-labelledby="history-page-title" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 id="history-page-title" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Scan History
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isSignedIn && !dontSaveScans
              ? `Only you can view these saved scans. Expired scans are automatically deleted after ${retentionDays} days.`
              : 'Showing checks from your current session only (not saved to cloud).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="px-gutter-md py-2 rounded border border-danger/40 text-danger dark:text-dark-tertiary font-label text-label-lg hover:bg-danger-container/50"
            >
              Clear all
            </button>
          )}
          <button
            type="button"
            onClick={onOpenChecker}
            className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
          >
            New Scan
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap gap-gutter-sm">
          {[
            { id: 'all', label: `All (${items.length})` },
            { id: 'risky', label: `Risky (${items.filter((i) => i.score >= 30).length})` },
            { id: 'safe', label: `Safe (${items.filter((i) => i.score < 30).length})` },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setRiskFilter(btn.id)}
              className={`px-3 py-1.5 rounded font-label text-label-sm border ${
                riskFilter === btn.id
                  ? 'bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search past scans..."
          className="w-full sm:w-64 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface"
        />
      </div>

      {filtered.length === 0 ? (
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-headline-lg text-light-on-surface-variant" aria-hidden="true">
            history_toggle_off
          </span>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {items.length === 0 ? 'No scans recorded yet' : 'No scans match your filter'}
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Run a check in the Scam Checker to inspect a message, website link, email, or job offer.
          </p>
        </article>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {filtered.map((item) => {
            const badgeCls =
              item.score >= 60
                ? 'bg-danger-container text-on-danger-container'
                : item.score >= 30
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-safe-container text-on-safe-container';

            return (
              <li
                key={item.id}
                className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface break-words">
                    {item.fullText.length > 160 ? `${item.fullText.slice(0, 160)}…` : item.fullText}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {item.tabLabel} · {item.category} · {item.time}
                    {item.savedToCloud ? ' · Saved to your account' : ' · Local session only'}
                  </span>
                </div>

                <div className="flex items-center gap-gutter-md shrink-0">
                  <span className={`px-2.5 py-1 rounded font-mono text-label-sm tabular-nums ${badgeCls}`}>
                    {item.score}/100
                  </span>
                  <button
                    type="button"
                    onClick={() => onReload(item)}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
                  >
                    Open in Checker
                  </button>
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="font-label text-label-sm text-danger dark:text-dark-tertiary hover:underline underline-offset-4"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
