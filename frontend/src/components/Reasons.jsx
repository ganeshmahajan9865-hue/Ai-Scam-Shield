const BADGE_TONES = {
  high: 'bg-danger-container text-on-danger-container',
  warn: 'bg-warning-container text-on-warning-container',
  safe: 'bg-safe-container text-on-safe-container',
};

export default function Reasons({ reasons }) {
  if (!reasons || reasons.length === 0) return null;

  return (
    <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
      <header className="flex items-center gap-gutter-sm">
        <span
          className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
          aria-hidden="true"
        >
          fact_check
        </span>
        <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Why it looks this way
        </h3>
      </header>

      <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {reasons.map((reason, idx) => (
          <li key={`${reason.tag}-${idx}`} className="flex items-start gap-gutter-sm">
            <span
              className={`px-2 py-0.5 rounded font-label text-label-sm shrink-0 mt-0.5 ${
                BADGE_TONES[reason.severity] || BADGE_TONES.safe
              }`}
            >
              {reason.tag}
            </span>
            <span>{reason.msg}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
