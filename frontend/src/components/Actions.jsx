export default function Actions({ actions }) {
  if (!actions || actions.length === 0) return null;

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
      </article>

      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        This is a helpful guide, not a guarantee. No tool can spot every scam. If something feels wrong, trust that
        feeling and check with the real company.
      </p>
    </>
  );
}
