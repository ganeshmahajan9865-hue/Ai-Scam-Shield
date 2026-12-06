import Tabs from './Tabs';
import { LANGUAGE_OPTIONS } from '../utils/analyzer';

export default function Header({
  activeTab,
  onSelectTab,
  onTryExample,
  onCheckNow,
  isLoading,
  language,
  onChangeLanguage,
}) {
  return (
    <header className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-b border-light-outline-variant dark:border-dark-outline-variant px-page-margin md:px-gutter-xl pt-gutter-lg">
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                Not sure if it’s a scam? Check it first.
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="w-1.5 h-1.5 rounded-full bg-safe dark:bg-dark-primary" aria-hidden="true" />
                ML + Rule API
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose text-pretty">
              Paste a message, link, email or offer you received. Our AI security API combines ML, language rules, URL
              inspection, and threat lists to explain the risk.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <label htmlFor="lang-select" className="sr-only">
              Explanation language
            </label>
            <select
              id="lang-select"
              value={language}
              disabled={isLoading}
              onChange={(e) => onChangeLanguage(e.target.value)}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface px-3 py-2.5 font-label text-label-lg focus:border-light-primary dark:focus:border-dark-primary focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={isLoading}
              onClick={onTryExample}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-primary dark:text-dark-primary font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary transition-colors duration-state-change ease-state-change"
            >
              <span>Try an example</span>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={onCheckNow}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container dark:hover:opacity-90 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary transition-colors duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {isLoading ? 'hourglass_top' : 'search_check'}
              </span>
              <span>{isLoading ? 'Checking...' : 'Check now'}</span>
            </button>
          </div>
        </div>

        <Tabs activeTab={activeTab} onSelectTab={onSelectTab} />
      </div>
    </header>
  );
}
