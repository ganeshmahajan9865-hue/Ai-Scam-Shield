import { useRef } from 'react';
import { MAX_TEXT_LENGTH, MAX_WEBSITE_LENGTH, TAB_CONFIG } from '../utils/analyzer';

const READY_CAPABILITIES = [
  {
    icon: 'psychology',
    iconColor: 'text-accent',
    title: 'Social Engineering',
    desc: 'Urgency, fear, and fake authority claims',
  },
  {
    icon: 'link',
    iconColor: 'text-light-primary dark:text-dark-primary',
    title: 'Domain Anatomy',
    desc: 'Spoofed brands, shorteners, raw IPs',
  },
  {
    icon: 'payments',
    iconColor: 'text-warning',
    title: 'Financial Traps',
    desc: 'Registration fees, prizes, UPI requests',
  },
  {
    icon: 'password',
    iconColor: 'text-danger',
    title: 'Credential Theft',
    desc: 'OTP, PIN, CVV, KYC, or APK requests',
  },
];

export default function InputBox({
  activeTab,
  value,
  onChange,
  onClear,
  onSubmit,
  onUploadFile,
  isLoading,
  inputRef,
  showReadyState,
}) {
  const cfg = TAB_CONFIG[activeTab];
  const maxLen = activeTab === 'web' ? MAX_WEBSITE_LENGTH : MAX_TEXT_LENGTH;
  const charText = `${value.length.toLocaleString()} / ${maxLen.toLocaleString()} chars`;
  const fileRef = useRef(null);

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && onUploadFile) {
      onUploadFile(file);
    }
  };

  return (
    <>
      <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <label htmlFor="inp" className="font-label text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {cfg.label}
            </label>
            <div className="flex items-center gap-gutter-md">
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {charText}
              </span>
              <button
                type="button"
                onClick={onClear}
                className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant underline underline-offset-4 hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <span>Clear</span>
              </button>
            </div>
          </div>

          <textarea
            id="inp"
            ref={inputRef}
            rows={7}
            maxLength={maxLen}
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, maxLen))}
            onKeyDown={handleKeyDown}
            placeholder={cfg.placeholder}
            className="w-full min-h-[220px] rounded bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg font-body text-lg leading-relaxed text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-outline focus:border-light-primary dark:focus:border-dark-primary focus:ring-2 focus:ring-light-primary dark:focus:ring-dark-primary focus:outline-none resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              We never open your link or save what you paste.
            </span>
            <div className="flex items-center gap-gutter-md">
              {onUploadFile && (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".txt,.eml,.csv,text/plain,text/csv,message/rfc822"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary dark:text-dark-primary underline underline-offset-4 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-base" aria-hidden="true">
                      upload_file
                    </span>
                    <span>Upload .txt / .eml / .csv (max 256 KB)</span>
                  </button>
                </>
              )}
              <span className="font-mono text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Ctrl + Enter to scan
              </span>
            </div>
          </div>
        </div>
      </article>

      {showReadyState && (
        <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary"
              aria-hidden="true"
            >
              fact_check
            </span>
            <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">
              What this AI check looks for
            </h2>
          </div>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
            Paste anything above and click{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">Check now</strong> (or{' '}
            <strong className="text-light-on-surface dark:text-dark-on-surface">Try an example</strong>) to inspect
            rushing language, OTP or fee requests, look-alike brand domains, and suspicious links.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pt-gutter-xs">
            {READY_CAPABILITIES.map((cap) => (
              <div
                key={cap.title}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-md flex items-start gap-gutter-sm"
              >
                <span className={`material-symbols-outlined text-title-lg shrink-0 mt-0.5 ${cap.iconColor}`} aria-hidden="true">
                  {cap.icon}
                </span>
                <div className="flex flex-col">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {cap.title}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {cap.desc}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </article>
      )}
    </>
  );
}
