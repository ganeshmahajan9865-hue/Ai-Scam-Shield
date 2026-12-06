export default function History({ items, onReload, onDelete, onClear, isSignedIn, dontSaveScans, retentionDays }) {
  if (!items || items.length === 0) return null;

  const headingLabel =
    isSignedIn && !dontSaveScans
      ? `Your saved scans (auto-delete: ${retentionDays}d)`
      : 'Checks in this session (not saved)';

  return (
    <section
      id="history-section"
      aria-labelledby="history-heading"
      className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md"
    >
      <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
            aria-hidden="true"
          >
            history
          </span>
          <h2 id="history-heading" className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {headingLabel}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant underline underline-offset-4 hover:text-light-on-surface dark:hover:text-dark-on-surface"
        >
          Clear all
        </button>
      </div>

      <ul className="flex flex-col gap-gutter-sm">
        {items.map((item) => {
          const badgeCls =
            item.score >= 60
              ? 'bg-danger-container text-on-danger-container'
              : item.score >= 30
                ? 'bg-warning-container text-on-warning-container'
                : 'bg-safe-container text-on-safe-container';

          return (
            <li
              key={item.id}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm flex items-center justify-between gap-gutter-md"
            >
              <div className="flex flex-col min-w-0">
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {item.snippet}
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.tabLabel} · {item.category} · {item.time}
                  {item.savedToCloud ? ' · Saved' : ' · Local only'}
                </span>
              </div>

              <div className="flex items-center gap-gutter-sm shrink-0">
                <span className={`px-2 py-0.5 rounded font-mono text-label-sm tabular-nums ${badgeCls}`}>
                  {item.score}/100
                </span>
                <button
                  type="button"
                  onClick={() => onReload(item)}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
                >
                  Reload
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
    </section>
  );
}
