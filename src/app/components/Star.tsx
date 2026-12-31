export default function Star({ filled = true, className = '' }: { filled?: boolean; className?: string }) {
  return (
    <svg className={`star ${filled ? 'filled' : ''} ${className}`} viewBox="0 0 24 24" aria-hidden focusable={false}>
      <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" strokeLinejoin="round" />
    </svg>
  );
}
