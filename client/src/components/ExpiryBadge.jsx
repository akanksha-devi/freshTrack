const META = {
  fresh: { cls: 'stamp-fresh', text: 'Fresh' },
  expiring_soon: { cls: 'stamp-soon', text: 'Expiring soon' },
  expired: { cls: 'stamp-expired', text: 'Expired' },
  unknown: { cls: 'stamp-unknown', text: 'No date' },
  depleted: { cls: 'stamp-unknown', text: 'Used up' },
};

// The "stamp": a bordered label like the ones printed on packaging. Used everywhere status appears.
export default function ExpiryBadge({ status, large = false }) {
  const meta = META[status] || META.unknown;
  return <span className={`stamp ${meta.cls}${large ? ' stamp-lg' : ''}`}>{meta.text}</span>;
}
