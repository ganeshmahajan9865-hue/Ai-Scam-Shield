import { useState } from 'react';

const FEEDBACK_CHOICES = [
  { verdict: 'accurate', label: 'Accurate' },
  { verdict: 'false_positive', label: 'False alarm' },
  { verdict: 'missed_scam', label: 'Missed a scam' },
];

export default function Actions({ actions, isSignedIn, onSubmitFeedback }) {
  const [submittedVerdict, setSubmittedVerdict] = useState('');
  const [comment, setComment] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  if (!actions || actions.length === 0) return null;

  const handleFeedback = async (verdict) => {
    setFeedbackError('');
    try {
      await onSubmitFeedback(verdict, comment);
      setSubmittedVerdict(verdict);
      setComment('');
    } catch (err) {
      setFeedbackError(err.message || 'Could not save feedback.');
    }
  };

  return (
    <>
      <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm">
        <header className="flex items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-title-lg text-light-primary dark:text-dark-primary"
            aria-hidden="true"
          >
            checklist
          </span>
          <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            What you should do
          </h3>
        </header>

        <ul className="list-disc pl-5 flex flex-col gap-gutter-xs font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {actions.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ul>

        <div className="pt-gutter-sm mt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Was this result accurate?
            </span>
            {isSignedIn ? (
              submittedVerdict ? (
                <span className="font-label text-label-sm text-safe dark:text-emerald-300">
                  Feedback saved ({submittedVerdict.replace('_', ' ')})
                </span>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {FEEDBACK_CHOICES.map((choice) => (
                    <button
                      key={choice.verdict}
                      type="button"
                      onClick={() => handleFeedback(choice.verdict)}
                      className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-label text-label-sm hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                    >
                      {choice.label}
                    </button>
                  ))}
                </div>
              )
            ) : (
              <span className="font-body text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Sign in from the left panel to save feedback.
              </span>
            )}
          </div>
          {isSignedIn && !submittedVerdict && (
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Optional note (never includes raw text unless you write it)"
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2.5 py-1.5 text-xs text-light-on-surface dark:text-dark-on-surface"
            />
          )}
          {feedbackError && <span className="text-xs text-danger dark:text-dark-tertiary">{feedbackError}</span>}
        </div>
      </article>

      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        This is a helpful guide, not a guarantee. No tool can spot every scam. If something feels wrong, trust that
        feeling and check with the real company.
      </p>
    </>
  );
}
