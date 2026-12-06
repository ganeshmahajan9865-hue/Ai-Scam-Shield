import { useState } from 'react';

const SCAM_TYPES = [
  { value: 'kyc', label: 'KYC / Bank' },
  { value: 'upi', label: 'UPI Fraud' },
  { value: 'otp', label: 'OTP Theft' },
  { value: 'job_fee', label: 'Fake Job / Fee' },
  { value: 'voice_call', label: 'Voice / Digital Arrest' },
  { value: 'phishing_link', label: 'Phishing Link' },
  { value: 'other', label: 'Other' },
];

const CHANNELS = [
  { value: 'message', label: 'Message / SMS' },
  { value: 'website', label: 'Website link' },
  { value: 'email', label: 'Email' },
  { value: 'offer', label: 'Offer or job' },
  { value: 'voice', label: 'Voice call' },
];

const TYPE_LABEL_MAP = Object.fromEntries(SCAM_TYPES.map((t) => [t.value, t.label]));

const CHANNEL_TO_TAB = {
  message: 'msg',
  website: 'web',
  email: 'mail',
  offer: 'offer',
  voice: 'voice',
};

export default function CommunityPage({
  reports,
  user,
  onSubmitReport,
  onDeleteReport,
  onTestIndicator,
  onOpenChecker,
}) {
  const [scamType, setScamType] = useState('upi');
  const [channel, setChannel] = useState('message');
  const [indicator, setIndicator] = useState('');
  const [summary, setSummary] = useState('');
  const [region, setRegion] = useState('India');
  const [filterType, setFilterType] = useState('all');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setBusy(true);
    try {
      await onSubmitReport({ scamType, channel, indicator, summary, region });
      setIndicator('');
      setSummary('');
      setSuccessMsg('Report shared with the community feed (avoid sharing personal phone numbers or OTPs).');
    } catch (err) {
      setErrorMsg(err.message || 'Could not submit community report.');
    } finally {
      setBusy(false);
    }
  };

  const filtered = (reports || []).filter((r) => filterType === 'all' || r.scam_type === filterType);

  return (
    <section aria-labelledby="community-page-title" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 id="community-page-title" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Community Scam Reports
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Share suspicious domains, call scripts, and scam patterns to warn others. Never post personal OTPs, bank
            accounts, or private phone numbers.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenChecker}
          className="px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container"
        >
          Back to Checker
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Report Submission Card */}
        <article className="lg:col-span-5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Report a scam pattern
          </h2>

          {!user ? (
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in from the left panel to publish a community scam warning. Anyone can browse reported patterns below.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-1">
                  <label htmlFor="comm-type" className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    Scam type
                  </label>
                  <select
                    id="comm-type"
                    value={scamType}
                    onChange={(e) => setScamType(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 py-2 text-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {SCAM_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="comm-channel" className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                    Channel
                  </label>
                  <select
                    id="comm-channel"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 py-2 text-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {CHANNELS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="comm-ind" className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  Suspicious link, domain, or short phrase
                </label>
                <input
                  id="comm-ind"
                  type="text"
                  required
                  minLength={3}
                  maxLength={240}
                  value={indicator}
                  onChange={(e) => setIndicator(e.target.value)}
                  placeholder="e.g. http://sbi-kyc-update.xyz/login or 'digital arrest CBI call'"
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-sm text-light-on-surface dark:text-dark-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="comm-sum" className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  What happened?
                </label>
                <textarea
                  id="comm-sum"
                  rows={3}
                  required
                  minLength={5}
                  maxLength={600}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe the trick without any personal details..."
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-sm text-light-on-surface dark:text-dark-on-surface"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="comm-region" className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                  Region
                </label>
                <input
                  id="comm-region"
                  type="text"
                  maxLength={80}
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-3 py-2 text-sm text-light-on-surface dark:text-dark-on-surface"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="mt-1 px-gutter-md py-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
              >
                {busy ? 'Publishing...' : 'Submit community report'}
              </button>

              {errorMsg && <p className="text-xs text-danger dark:text-dark-tertiary">{errorMsg}</p>}
              {successMsg && <p className="text-xs text-safe dark:text-emerald-300">{successMsg}</p>}
            </form>
          )}
        </article>

        {/* Community Feed */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-2.5 py-1 rounded font-label text-label-sm border ${
                filterType === 'all'
                  ? 'bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              All ({reports.length})
            </button>
            {SCAM_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setFilterType(t.value)}
                className={`px-2.5 py-1 rounded font-label text-label-sm border ${
                  filterType === t.value
                    ? 'bg-light-primary text-light-on-primary border-light-primary dark:bg-dark-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-xl text-center">
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No community reports yet in this category. Sign in to share the first warning.
              </p>
            </article>
          ) : (
            <ul className="flex flex-col gap-gutter-sm">
              {filtered.map((rep) => (
                <li
                  key={rep.id}
                  className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-warning-container text-on-warning-container font-label text-label-sm">
                        {TYPE_LABEL_MAP[rep.scam_type] || rep.scam_type}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {rep.channel} · {rep.region || 'India'}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {new Date(rep.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="font-mono text-sm text-light-on-surface dark:text-dark-on-surface break-words">
                    {rep.indicator}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {rep.summary}
                  </p>

                  <div className="flex items-center gap-gutter-md pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onTestIndicator({
                          sampleTab: CHANNEL_TO_TAB[rep.channel] || 'msg',
                          sampleText: rep.indicator,
                        })
                      }
                      className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
                    >
                      Scan this pattern →
                    </button>
                    {user && user.id === rep.reporter_id && (
                      <button
                        type="button"
                        onClick={() => onDeleteReport(rep.id)}
                        className="font-label text-label-sm text-danger dark:text-dark-tertiary hover:underline underline-offset-4"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
