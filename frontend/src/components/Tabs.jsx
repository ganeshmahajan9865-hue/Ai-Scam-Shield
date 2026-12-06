import { TAB_CONFIG, TAB_ORDER } from '../utils/analyzer';

export default function Tabs({ activeTab, onSelectTab }) {
  return (
    <div className="flex items-center justify-between gap-gutter-md">
      <div role="tablist" aria-label="What are you checking?" className="flex flex-wrap gap-gutter-lg">
        {TAB_ORDER.map((tabId) => {
          const selected = activeTab === tabId;
          return (
            <button
              key={tabId}
              type="button"
              role="tab"
              id={`tab-${tabId}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => onSelectTab(tabId)}
              className={`inline-flex items-center gap-gutter-xs pb-3 border-b-2 font-label text-label-lg transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                selected
                  ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                  : 'border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span>{TAB_CONFIG[tabId].shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
