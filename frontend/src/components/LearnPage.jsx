import { TRICK_ITEMS } from '../utils/analyzer';

const SCAM_GUIDES = [
  {
    id: 'otp',
    icon: 'password',
    badge: 'OTP Scams',
    badgeTone: 'danger',
    title: 'Never share an OTP, PIN, or verification code',
    summary:
      'Scammers pretend to be your bank, delivery agent, or customer care and say they need an OTP to cancel an order, update KYC, or unlock a refund.',
    redFlags: [
      'Urgent warnings that your account or SIM will be blocked today',
      'Claims that an OTP is needed to “cancel” a debit or parcel',
      'Requests to forward a 6-digit SMS code or install screen-sharing apps',
    ],
    rule: 'An OTP only authorizes an action. No real bank or delivery company ever asks you to read it aloud or send it back.',
    trickKey: 'otp',
  },
  {
    id: 'jobs',
    icon: 'work_alert',
    badge: 'Fake Jobs',
    badgeTone: 'warning',
    title: 'Real jobs never ask you to pay a fee first',
    summary:
      'Fraudsters offer easy work-from-home tasks (liking videos, rating hotels, data entry) or fake MNC offer letters and demand a registration, training, or laptop deposit.',
    redFlags: [
      'Promises of ₹3,000–₹8,000 daily with zero experience required',
      'Small initial payouts followed by bigger “prepaid merchant tasks”',
      'Requests for registration, uniform, or refundable security fees',
    ],
    rule: 'If you have to pay money to unlock a salary, task batch, or lottery prize, it is a scam.',
    trickKey: 'fee',
  },
  {
    id: 'upi',
    icon: 'qr_code_scanner',
    badge: 'UPI Fraud',
    badgeTone: 'danger',
    title: 'You never enter your UPI PIN to receive money',
    summary:
      'Attackers send fake “collect money” requests, malicious QR codes, or bogus cashback links claiming you must enter your UPI PIN to credit funds into your bank.',
    redFlags: [
      'Buyer on OLX/Facebook asks you to scan a QR code to get paid',
      'SMS or WhatsApp link promising instant PhonePe/GPay cashback',
      'Strangers claiming they sent money by mistake and pressuring instant return',
    ],
    rule: 'Scanning a QR code or entering a UPI PIN ALWAYS sends money out of your account—it never brings money in.',
    sample: {
      sampleTab: 'msg',
      sampleText:
        'Congratulations! You received ₹14,500 PhonePe cashback. Open your UPI app, accept the collect request, and enter your UPI PIN to receive the money.',
    },
  },
];

export default function LearnPage({ onTestTrick, onOpenChecker }) {
  const trickByKey = Object.fromEntries(TRICK_ITEMS.map((t) => [t.key, t]));

  return (
    <section aria-labelledby="learn-page-title" className="flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-start justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 id="learn-page-title" className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Learn to Spot Scams
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-prose">
            Short, practical guides on the three most common digital scams in India—and how to test any suspicious text.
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

      {/* Three Short Guides: OTP Scams, Fake Jobs, UPI Fraud */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
        {SCAM_GUIDES.map((guide) => {
          const badgeCls =
            guide.badgeTone === 'danger'
              ? 'bg-danger-container text-on-danger-container'
              : 'bg-warning-container text-on-warning-container';
          const sample = guide.sample || trickByKey[guide.trickKey];

          return (
            <article
              key={guide.id}
              className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="material-symbols-outlined text-headline-md text-light-primary dark:text-dark-primary" aria-hidden="true">
                    {guide.icon}
                  </span>
                  <span className={`px-2 py-0.5 rounded font-label text-label-sm ${badgeCls}`}>{guide.badge}</span>
                </div>

                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {guide.title}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {guide.summary}
                </p>

                <div className="flex flex-col gap-1 pt-1">
                  <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface uppercase">
                    Warning signs
                  </span>
                  <ul className="list-disc pl-5 flex flex-col gap-1 font-body text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {guide.redFlags.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
                <p className="font-body text-sm text-light-on-surface dark:text-dark-on-surface">
                  <strong>Remember:</strong> {guide.rule}
                </p>
                {sample && (
                  <button
                    type="button"
                    onClick={() => onTestTrick(sample)}
                    className="self-start font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline underline-offset-4"
                  >
                    Test an example in Scam Checker →
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Emergency Helpline Banner */}
      <article className="rounded-lg bg-light-primary dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-1 max-w-prose">
          <h2 className="font-title text-title-lg">Already clicked or sent money?</h2>
          <p className="font-body text-body-md text-light-on-primary-container dark:text-dark-on-primary-container/90">
            Call your bank’s fraud helpline immediately to freeze your card/UPI, then report on the National Cyber Crime
            portal or call <strong>1930</strong> right away.
          </p>
        </div>
        <div className="flex items-center gap-gutter-md font-mono text-title-lg">
          <span className="px-3 py-1.5 rounded bg-light-primary-container dark:bg-dark-surface-container">1930</span>
          <a
            href="https://cybercrime.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            cybercrime.gov.in
          </a>
        </div>
      </article>
    </section>
  );
}
