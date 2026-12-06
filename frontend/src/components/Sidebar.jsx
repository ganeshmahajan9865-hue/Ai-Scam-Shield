export default function Sidebar({ activeNav, onSelectNav, historyCount, isDark, onToggleTheme }) {
  const navItems = [
    { id: 'checker-section', icon: 'search_check', label: 'Scam Checker' },
    { id: 'tricks-section', icon: 'warning', label: 'Common Tricks' },
    { id: 'rule-section', icon: 'shield', label: 'One Simple Rule' },
    { id: 'history-section', icon: 'history', label: 'Session Scans', count: historyCount },
  ];

  const activeCls =
    'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container';
  const inactiveCls =
    'text-light-on-primary-container dark:text-dark-on-surface-variant hover:bg-light-primary-container dark:hover:bg-dark-surface-container hover:text-light-on-primary dark:hover:text-dark-on-surface';

  return (
    <aside className="bg-light-primary dark:bg-dark-surface-container-lowest text-light-on-primary flex flex-col justify-between p-gutter-lg border-b lg:border-b-0 lg:border-r border-light-primary-container dark:border-dark-outline-variant lg:sticky lg:top-0 lg:h-screen">
      <div className="flex flex-col gap-gutter-xl">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div
              className="w-9 h-9 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-title-lg icon-filled">verified_user</span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-md text-light-on-primary dark:text-dark-on-surface leading-tight">
                ScamShield
              </span>
              <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-primary tracking-wide">
                AI Security Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm lg:hidden">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded bg-light-primary-container dark:bg-dark-surface-container text-light-on-primary-container flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            <span className="font-mono text-mono-md text-light-on-primary-container tabular-nums">1930</span>
          </div>
        </div>

        <nav aria-label="Workspace navigation" className="hidden lg:flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-on-surface-variant uppercase px-gutter-sm mb-1">
              Workspace
            </span>
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => onSelectNav(item.id)}
                className={`flex items-center justify-between gap-gutter-sm px-gutter-sm py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                  activeNav === item.id ? activeCls : inactiveCls
                }`}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="font-mono text-mono-md tabular-nums opacity-80">{item.count}</span>
                )}
              </a>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-on-surface-variant uppercase px-gutter-sm mb-1">
              Support
            </span>
            <a
              href="#helpline-section"
              onClick={() => onSelectNav('helpline-section')}
              className={`flex items-center justify-between gap-gutter-sm px-gutter-sm py-2.5 rounded font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                activeNav === 'helpline-section' ? activeCls : inactiveCls
              }`}
            >
              <span className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  call
                </span>
                <span>Helpline</span>
              </span>
              <span className="font-mono text-mono-md tabular-nums">1930</span>
            </a>
          </div>
        </nav>
      </div>

      <div className="hidden lg:flex flex-col gap-gutter-md">
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded border border-light-primary-container dark:border-dark-outline-variant bg-light-primary-container/60 dark:bg-dark-surface-container text-light-on-primary-container dark:text-dark-on-surface hover:bg-light-primary-container dark:hover:bg-dark-surface-container-high transition-colors duration-state-change ease-state-change font-label text-label-sm"
        >
          <span className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
            <span>{isDark ? 'Light appearance' : 'Dark appearance'}</span>
          </span>
          <span className="font-mono text-label-sm opacity-80">{isDark ? 'ON' : 'OFF'}</span>
        </button>

        <div className="flex items-start gap-gutter-sm pt-gutter-md border-t border-light-primary-container dark:border-dark-outline-variant">
          <span
            className="material-symbols-outlined text-title-lg text-light-on-primary-container dark:text-dark-primary shrink-0 mt-0.5"
            aria-hidden="true"
          >
            lock
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-light-on-primary dark:text-dark-on-surface">
              Private by design
            </span>
            <span className="font-body text-body-md text-light-on-primary-container dark:text-dark-on-surface-variant">
              Never opens links or saves what you paste.
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
