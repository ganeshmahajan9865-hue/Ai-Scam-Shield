import { useState } from 'react';

const RETENTION_OPTIONS = [
  { days: 1, label: '1 day' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

export default function Sidebar({
  activePage,
  onSelectPage,
  historyCount,
  isDark,
  onToggleTheme,
  user,
  authEnabled,
  dontSaveScans,
  retentionDays,
  onToggleDontSave,
  onChangeRetention,
  onSignIn,
  onSignUp,
  onSignOut,
}) {
  const [authMode, setAuthMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [showAuthForm, setShowAuthForm] = useState(false);

  const navItems = [
    { id: 'checker', icon: 'search_check', label: 'Scam Checker' },
    { id: 'dashboard', icon: 'bar_chart', label: 'Dashboard' },
    { id: 'history', icon: 'history', label: 'History', count: historyCount },
    { id: 'learn', icon: 'menu_book', label: 'Learn' },
    { id: 'community', icon: 'campaign', label: 'Community' },
  ];

  const activeCls =
    'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container';
  const inactiveCls =
    'text-light-on-primary-container dark:text-dark-on-surface-variant hover:bg-light-primary-container dark:hover:bg-dark-surface-container hover:text-light-on-primary dark:hover:text-dark-on-surface';

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    setAuthBusy(true);
    try {
      if (authMode === 'signup') {
        await onSignUp(email.trim(), password);
        setAuthMsg('Check your email to confirm or sign in.');
      } else {
        await onSignIn(email.trim(), password);
        setShowAuthForm(false);
      }
      setPassword('');
    } catch (err) {
      setAuthMsg(err.message || 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <aside className="bg-light-primary dark:bg-dark-surface-container-lowest text-light-on-primary flex flex-col justify-between p-gutter-lg border-b lg:border-b-0 lg:border-r border-light-primary-container dark:border-dark-outline-variant lg:sticky lg:top-0 lg:min-h-screen gap-gutter-lg">
      <div className="flex flex-col gap-gutter-lg">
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

        <nav aria-label="Mobile workspace navigation" className="flex lg:hidden flex-wrap gap-1.5">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`px-2.5 py-1.5 rounded font-label text-xs ${
                activePage === item.id ? activeCls : inactiveCls
              }`}
            >
              {item.label}
              {typeof item.count === 'number' ? ` (${item.count})` : ''}
            </button>
          ))}
        </nav>

        <nav aria-label="Workspace navigation" className="hidden lg:flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-on-surface-variant uppercase px-gutter-sm mb-1">
              Pages
            </span>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPage(item.id)}
                className={`w-full text-left flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                  activePage === item.id ? activeCls : inactiveCls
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
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-primary-container dark:text-dark-on-surface-variant uppercase px-gutter-sm mb-1">
              Support
            </span>
            <button
              type="button"
              onClick={() => onSelectPage('learn')}
              className={`w-full text-left flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded font-label text-label-lg transition-colors duration-state-change ease-state-change ${inactiveCls}`}
            >
              <span className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  call
                </span>
                <span>Helpline</span>
              </span>
              <span className="font-mono text-mono-md tabular-nums">1930</span>
            </button>
          </div>
        </nav>

        {/* Privacy & Supabase Auth Controls */}
        <div className="rounded bg-light-primary-container/60 dark:bg-dark-surface-container border border-light-primary-container dark:border-dark-outline-variant p-gutter-sm flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-primary dark:text-dark-on-surface uppercase">
              Account & Privacy
            </span>
            {authEnabled && user ? (
              <button
                type="button"
                onClick={onSignOut}
                className="font-label text-label-sm text-light-on-primary-container dark:text-dark-primary underline underline-offset-4"
              >
                Sign out
              </button>
            ) : (
              authEnabled && (
                <button
                  type="button"
                  onClick={() => setShowAuthForm((s) => !s)}
                  className="font-label text-label-sm text-light-on-primary dark:text-dark-primary underline underline-offset-4"
                >
                  {showAuthForm ? 'Close' : 'Sign in'}
                </button>
              )
            )}
          </div>

          {user && (
            <div className="text-xs text-light-on-primary-container dark:text-dark-on-surface-variant truncate">
              Signed in as <strong className="text-light-on-primary dark:text-dark-on-surface">{user.email}</strong>
            </div>
          )}

          {showAuthForm && !user && authEnabled && (
            <form onSubmit={handleAuthSubmit} className="flex flex-col gap-1.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                className="w-full rounded px-2 py-1.5 text-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
              />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full rounded px-2 py-1.5 text-xs bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
              />
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="submit"
                  disabled={authBusy}
                  className="px-2.5 py-1 rounded bg-light-surface-container-lowest text-light-primary font-label text-xs font-bold disabled:opacity-60"
                >
                  {authBusy ? 'Please wait...' : authMode === 'signin' ? 'Sign in' : 'Create account'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setAuthMsg('');
                  }}
                  className="text-xs text-light-on-primary-container underline underline-offset-4"
                >
                  {authMode === 'signin' ? 'New account?' : 'Have account?'}
                </button>
              </div>
              {authMsg && <p className="text-xs text-light-on-primary-container">{authMsg}</p>}
            </form>
          )}

          <label className="flex items-start gap-2 cursor-pointer text-xs text-light-on-primary-container dark:text-dark-on-surface-variant">
            <input
              type="checkbox"
              checked={dontSaveScans}
              onChange={(e) => onToggleDontSave(e.target.checked)}
              className="mt-0.5 rounded border-light-outline-variant text-light-primary focus:ring-0"
            />
            <span>Don’t save my scans</span>
          </label>

          {!dontSaveScans && (
            <div className="flex items-center justify-between gap-2 text-xs text-light-on-primary-container dark:text-dark-on-surface-variant">
              <label htmlFor="retention-select">Auto-delete after</label>
              <select
                id="retention-select"
                value={retentionDays}
                onChange={(e) => onChangeRetention(Number(e.target.value))}
                className="rounded px-1.5 py-0.5 text-xs bg-light-primary dark:bg-dark-surface-container-low text-light-on-primary dark:text-dark-on-surface border border-light-outline-variant/50"
              >
                {RETENTION_OPTIONS.map((opt) => (
                  <option key={opt.days} value={opt.days}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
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
              Never opens links. Row Level Security protects your saved scans.
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
