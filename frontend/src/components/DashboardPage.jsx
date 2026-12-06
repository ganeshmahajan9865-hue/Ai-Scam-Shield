import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function DashboardPage({ items, onOpenChecker, onOpenHistory, isSignedIn, dontSaveScans }) {
  const totalScans = items.length;
  const highRiskCount = items.filter((item) => item.score >= 60).length;
  const cautionCount = items.filter((item) => item.score >= 30 && item.score < 60).length;
  const riskyCount = highRiskCount + cautionCount;
  const safeCount = items.filter((item) => item.score < 30).length;
  const avgScore = totalScans > 0 ? Math.round(items.reduce((acc, cur) => acc + cur.score, 0) / totalScans) : 0;
  const riskyPct = totalScans > 0 ? Math.round((riskyCount / totalScans) * 100) : 0;

  const outcomeData = [
    { name: 'Safe', count: safeCount, fill: '#1B7A3E' },
    { name: 'Caution', count: cautionCount, fill: '#9A5B00' },
    { name: 'Likely scam', count: highRiskCount, fill: '#B91C1C' },
  ];

  const channelCounts = ['Message', 'Website link', 'Email', 'Offer or job'].map((label) => ({
    name: label === 'Website link' ? 'Website' : label === 'Offer or job' ? 'Offer' : label,
    count: items.filter((item) => item.tabLabel === label).length,
    fill: '#003A3E',
  }));

  return (
    <section aria-labelledby="dashboard-title" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 id="dashboard-title" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Security Dashboard
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isSignedIn && !dontSaveScans
              ? 'Overview of your saved scans protected by Row Level Security.'
              : 'Overview of checks in your current session (not saved to the cloud).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onOpenHistory}
            className="px-gutter-md py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary font-label text-label-lg hover:bg-light-surface-container-low"
          >
            View History
          </button>
          <button
            type="button"
            onClick={onOpenChecker}
            className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
          >
            New Scan
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
            Total scans
          </span>
          <span className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {totalScans}
          </span>
          <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            All channels checked
          </span>
        </article>

        <article className="rounded-lg border border-danger/40 bg-danger-container/50 dark:border-dark-tertiary/40 dark:bg-dark-tertiary-container/30 p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-danger-container dark:text-dark-on-tertiary-container uppercase">
            Potentially suspicious
          </span>
          <span className="font-headline text-display-lg-mobile text-danger dark:text-dark-tertiary tabular-nums">
            {riskyCount}
          </span>
          <span className="font-body text-xs text-on-danger-container dark:text-dark-on-tertiary-container">
            {riskyPct}% flagged potentially suspicious or scam
          </span>
        </article>

        <article className="rounded-lg border border-safe/40 bg-safe-container/50 dark:border-emerald-500/40 dark:bg-safe/15 p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-safe-container dark:text-emerald-200 uppercase">
            Low-risk results
          </span>
          <span className="font-headline text-display-lg-mobile text-safe dark:text-emerald-300 tabular-nums">
            {safeCount}
          </span>
          <span className="font-body text-xs text-on-safe-container dark:text-emerald-200">
            No major signs (no safety guarantee)
          </span>
        </article>

        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase">
            Average risk score
          </span>
          <span className="font-headline text-display-lg-mobile text-light-primary dark:text-dark-primary tabular-nums">
            {avgScore}/100
          </span>
          <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {highRiskCount} high-risk scam{highRiskCount === 1 ? '' : 's'}
          </span>
        </article>
      </div>

      {/* Recharts Visuals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Scans by risk level
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Safe vs Risky
            </span>
          </header>

          {totalScans === 0 ? (
            <div className="h-[220px] rounded border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex flex-col items-center justify-center gap-gutter-sm p-gutter-md text-center">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No scans yet. Run a check to see your risk breakdown chart.
              </p>
              <button
                type="button"
                onClick={onOpenChecker}
                className="px-gutter-md py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
              >
                Go to Scam Checker
              </button>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={outcomeData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#BFC8C9" opacity={0.45} />
                  <XAxis dataKey="name" tick={{ fontSize: 13 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 13 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {outcomeData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Scans by channel
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Message · Website · Email · Offer
            </span>
          </header>

          {totalScans === 0 ? (
            <div className="h-[220px] rounded border border-dashed border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center p-gutter-md text-center">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Channel activity appears once you scan a message, link, email, or offer.
              </p>
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelCounts} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#BFC8C9" opacity={0.45} />
                  <XAxis dataKey="name" tick={{ fontSize: 13 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 13 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0F5257" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
