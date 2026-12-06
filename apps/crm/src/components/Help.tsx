/** One-line explanation at the top of a page or section, so every screen says what it's for. */
export function Help({ children }: { children: React.ReactNode }) {
  return <p className="help">{children}</p>;
}

const STEPS = ['Scheduled', 'On the way', 'Authorized', 'Working', 'Finished', 'Paid'] as const;

/** Job progress bar: where the job is and what comes next. */
export function JobSteps({ current, next }: { current: number; next: string }) {
  return (
    <div className="steps-bar" aria-label="Job progress">
      <ol>{STEPS.map((s, i) => <li key={s} className={i < current ? 'done' : i === current ? 'now' : ''}>{s}</li>)}</ol>
      <p className="next"><b>Next:</b> {next}</p>
    </div>
  );
}
