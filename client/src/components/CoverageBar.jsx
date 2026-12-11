// A thin bar showing 0 to 100 percent. The text label carries the meaning; the bar is a visual aid.
export default function CoverageBar({ value, label }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="coverage" role="img" aria-label={`${label}: ${pct} percent`}>
      <div className="coverage-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}
