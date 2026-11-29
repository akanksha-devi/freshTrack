export default function Brand({ light = false }) {
  return (
    <span className={`brand${light ? ' brand-light' : ''}`}>
      <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 19c0-8 5-14 15-14 0 10-6 15-13 15-.7 0-1.4-.1-2-.3z" fill="currentColor" />
        <path d="M5 19c3-5 6-8 10-10" stroke={light ? '#1c3d27' : '#fff'} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
      FreshTrack
    </span>
  );
}
