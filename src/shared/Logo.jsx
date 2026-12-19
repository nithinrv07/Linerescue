export default function Logo({ pulse = true, className = "logo" }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <circle cx="16" cy="16" r="8.5" fill="none" stroke="var(--accent-fg)" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="3" fill="var(--accent-fg)" />
      {pulse && <path d="M3 16h5.5l2-4 3 8 2-4H29" fill="none" stroke="var(--accent-fg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity=".9" />}
    </svg>
  );
}
