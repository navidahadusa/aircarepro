/** One-tap Call / Text / Go (directions) row for customer, job and lead cards (CRM redesign 2027-01-01). */
export function QuickActions({ phone, address, compact }: { phone?: string | null; address?: string | null; compact?: boolean }) {
  if (!phone && !address) return null;
  return (
    <div className={`d-acts${compact ? ' compact' : ''}`}>
      {phone && <a className="d-act" href={`tel:${phone}`} aria-label="Call">Call</a>}
      {phone && <a className="d-act" href={`sms:${phone}`} aria-label="Text">Text</a>}
      {address && <a className="d-act" href={`https://maps.google.com/?q=${encodeURIComponent(address)}`} target="_blank" rel="noopener" aria-label="Directions">Go</a>}
    </div>
  );
}
