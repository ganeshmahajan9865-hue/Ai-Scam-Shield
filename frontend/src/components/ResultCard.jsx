const LEVEL_STYLES = {
  danger: {
    box: 'border-danger bg-danger-container text-on-danger-container dark:border-dark-tertiary dark:bg-dark-tertiary-container dark:text-dark-on-tertiary-container',
    bar: 'bg-danger dark:bg-dark-tertiary',
    icon: 'text-danger dark:text-dark-tertiary',
  },
  warning: {
    box: 'border-warning bg-warning-container text-on-warning-container dark:border-amber-500/50 dark:bg-warning/20 dark:text-amber-100',
    bar: 'bg-warning dark:bg-amber-400',
    icon: 'text-warning dark:text-amber-300',
  },
  safe: {
    box: 'border-safe bg-safe-container text-on-safe-container dark:border-emerald-500/50 dark:bg-safe/20 dark:text-emerald-100',
    bar: 'bg-safe dark:bg-emerald-400',
    icon: 'text-safe dark:text-emerald-300',
  },
};

function signalTone(signal) {
  if (signal.status === 'unavailable') {
    return 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
  }
  if ((signal.score ?? 0) >= 60) {
    return 'bg-danger-container text-on-danger-container';
  }
  if ((signal.score ?? 0) >= 30) {
    return 'bg-warning-container text-on-warning-container';
  }
  return 'bg-safe-container text-on-safe-container';
}

export default function ResultCard({ result }) {
  if (!result) return null;
  const tone = LEVEL_STYLES[result.level];
  const flagCountText = result.highlight.count === 1 ? '1 flag' : `${result.highlight.count} flags`;

  return (
    <>
      <div role="alert" className={`rounded-lg border p-gutter-lg flex flex-col gap-gutter-md ${tone.box}`}>
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <span className={`material-symbols-outlined text-headline-lg shrink-0 ${tone.icon}`} aria-hidden="true">
              {result.icon}
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h2 className="font-headline text-headline-md">{result.title}</h2>
                <span className="px-2 py-0.5 rounded font-label text-label-sm border border-current/20">
                  {result.category}
                </span>
              </div>
              <p className="font-body text-body-md">{result.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-col items-end shrink-0">
            <span className="font-mono text-headline-md tabular-nums">{result.score}/100</span>
            <span className="font-label text-label-sm opacity-80">Risk score</span>
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-surface-enter ease-surface-enter ${tone.bar}`}
            style={{ width: `${Math.max(result.score, 6)}%` }}
          />
        </div>
      </div>

      {result.explanation?.summary && (
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Plain-language explanation
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {result.explanation.source === 'gemini' ? 'Gemini (findings only)' : 'Rule summary'}
            </span>
          </header>
          <p className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface leading-relaxed text-pretty">
            {result.explanation.summary}
          </p>
        </article>
      )}

      {Array.isArray(result.signals) && result.signals.length > 0 && (
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
                aria-hidden="true"
              >
                analytics
              </span>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Security check breakdown
              </h3>
            </div>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Re-weighted across available checks
            </span>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
            {result.signals.map((sig) => {
              const isUnavailable = sig.status === 'unavailable';
              const weightPct = Math.round(sig.effective_weight * 100);
              const basePct = Math.round(sig.base_weight * 100);
              return (
                <div
                  key={sig.key}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      {sig.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded font-mono text-label-sm tabular-nums ${signalTone(sig)}`}>
                      {isUnavailable ? 'unavailable' : `${sig.score}/100`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-gutter-sm text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>{sig.detail}</span>
                    <span className="font-mono shrink-0 tabular-nums">
                      {isUnavailable ? `base ${basePct}%` : `${weightPct}% weight`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      )}

      {result.highlight.count > 0 && (
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
                aria-hidden="true"
              >
                highlighter_size_3
              </span>
              <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Flagged phrases in your text
              </h3>
            </div>
            <span className="font-mono text-mono-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {flagCountText}
            </span>
          </header>

          <div className="rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed break-words whitespace-pre-wrap">
            {result.highlight.segments.map((seg, idx) =>
              seg.severity ? (
                <mark key={idx} className={seg.severity === 'high' ? 'flag-mark' : 'flag-mark-warn'}>
                  {seg.text}
                </mark>
              ) : (
                <span key={idx}>{seg.text}</span>
              )
            )}
          </div>
        </article>
      )}

      {result.links.length > 0 && (
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
          <header className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              captive_portal
            </span>
            <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Link inspection (not opened)
            </h3>
          </header>

          <div className="flex flex-col gap-gutter-sm">
            {result.links.map((item, idx) => (
              <div
                key={`${item.host}-${idx}`}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-sm flex flex-col gap-gutter-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-mono text-mono-md text-light-on-surface dark:text-dark-on-surface break-all">
                    {item.host}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {typeof item.domain_age_days === 'number' && (
                      <span className="px-2 py-0.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-mono text-label-sm tabular-nums">
                        {item.domain_age_days}d old
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-label-sm ${
                        item.protocol === 'HTTPS'
                          ? 'bg-safe-container text-on-safe-container'
                          : 'bg-danger-container text-on-danger-container'
                      }`}
                    >
                      {item.protocol}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {item.flags.length > 0 ? (
                    item.flags.map((flag) => (
                      <span
                        key={flag}
                        className="px-2 py-0.5 rounded bg-warning-container text-on-warning-container font-label text-label-sm"
                      >
                        {flag}
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-safe-container text-on-safe-container font-label text-label-sm">
                      {item.official ? 'Recognized official domain' : 'No URL red flags detected'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </article>
      )}
    </>
  );
}
