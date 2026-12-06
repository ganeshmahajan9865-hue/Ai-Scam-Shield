import { useState } from 'react';
import { TRICK_ITEMS } from '../utils/analyzer';

export default function Learn({ onTestTrick }) {
  const [copied, setCopied] = useState(false);

  const handleCopy1930 = async () => {
    try {
      await navigator.clipboard.writeText('1930');
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <aside aria-label="Safety guides and helpline" className="min-w-0 flex flex-col gap-gutter-sm text-sm">
      <section id="rule-section" aria-label="One simple rule">
        <div
          role="note"
          className="rounded-lg bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container p-gutter-md flex flex-col gap-gutter-xs"
        >
          <div className="flex items-center gap-gutter-xs">
            <span
              className="material-symbols-outlined text-base text-light-on-primary dark:text-dark-on-primary-container shrink-0"
              aria-hidden="true"
            >
              shield
            </span>
            <h2 className="font-title text-[15px] font-bold text-light-on-primary dark:text-dark-on-primary-container">
              One simple rule
            </h2>
          </div>
          <p className="font-body text-[13px] leading-snug text-light-on-primary-container dark:text-dark-on-primary-container/90 text-pretty">
            Never share an OTP, PIN or password with anyone. Not even someone who says they are from your bank.
          </p>
        </div>
      </section>

      <section
        id="tricks-section"
        aria-labelledby="tricks-heading"
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-gutter-sm"
      >
        <div className="flex items-center justify-between gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant dark:border-dark-outline-variant">
          <h2 id="tricks-heading" className="font-title text-[15px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Common tricks to watch for
          </h2>
          <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {TRICK_ITEMS.length}
          </span>
        </div>

        <ol className="flex flex-col gap-gutter-sm">
          {TRICK_ITEMS.map((trick, idx) => {
            const isLast = idx === TRICK_ITEMS.length - 1;
            const badgeCls =
              trick.badgeTone === 'danger'
                ? 'bg-danger-container text-on-danger-container'
                : 'bg-warning-container text-on-warning-container';

            return (
              <li
                key={trick.key}
                className={`flex flex-col gap-0.5 ${
                  isLast ? '' : 'pb-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <h3 className="font-label text-[13px] font-bold text-light-on-surface dark:text-dark-on-surface">
                    {trick.title}
                  </h3>
                  <span className={`px-1.5 py-0.5 rounded font-label text-[11px] font-bold shrink-0 ${badgeCls}`}>
                    {trick.badge}
                  </span>
                </div>
                <p className="font-body text-[13px] leading-snug text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                  {trick.description}
                </p>
                <button
                  type="button"
                  onClick={() => onTestTrick(trick)}
                  className="self-start font-label text-[12px] font-bold text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
                >
                  Test this pattern →
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section
        id="helpline-section"
        aria-labelledby="helpline-heading"
        className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-xs"
      >
        <div className="flex items-center gap-gutter-xs">
          <span className="material-symbols-outlined text-base text-accent shrink-0" aria-hidden="true">
            call
          </span>
          <h2 id="helpline-heading" className="font-title text-[15px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Report a scam in India
          </h2>
        </div>
        <p className="font-body text-[13px] leading-snug text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
          If you already lost money, call the national cyber crime helpline right away or file a report online.
        </p>
        <div className="flex flex-col gap-1 pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Helpline
            </span>
            <button
              type="button"
              onClick={handleCopy1930}
              title="Copy 1930"
              className="inline-flex items-center gap-1 font-mono text-[13px] font-bold text-light-primary dark:text-dark-primary tabular-nums hover:underline underline-offset-4"
            >
              <span>{copied ? 'Copied 1930' : '1930'}</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                content_copy
              </span>
            </button>
          </div>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Portal
            </span>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[13px] font-bold text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
            >
              <span>cybercrime.gov.in</span>
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                open_in_new
              </span>
            </a>
          </div>
        </div>
      </section>
    </aside>
  );
}
