/** Fips, the fox who guides through the game. The same drawing is in public/icons/icon.svg. */
export type Mood = 'calm' | 'happy' | 'think';

const EYES = {
  calm: <><circle cx="38" cy="55" r="5" /><circle cx="62" cy="55" r="5" /></>,
  happy: <path d="M32 57q6-9 12 0M56 57q6-9 12 0" fill="none" stroke="#22304d" strokeWidth="4" strokeLinecap="round" />,
  think: <><circle cx="40" cy="51" r="5" /><circle cx="64" cy="51" r="5" /></>,
};

export default function Fox({ mood = 'calm', className = '' }: { mood?: Mood; className?: string }) {
  return (
    <svg className={`fox ${mood} ${className}`} viewBox="0 0 100 100" aria-hidden focusable={false}>
      <path d="M12 8 L42 27 L17 52 Z" fill="#e8742c" stroke="#e8742c" strokeWidth="6" strokeLinejoin="round" />
      <path d="M88 8 L58 27 L83 52 Z" fill="#e8742c" stroke="#e8742c" strokeWidth="6" strokeLinejoin="round" />
      <path d="M18 17 L34 28 L21 41 Z M82 17 L66 28 L79 41 Z" fill="#22304d" />
      <path d="M50 21 C78 21 91 38 91 54 C91 74 66 93 50 93 C34 93 9 74 9 54 C9 38 22 21 50 21 Z" fill="#f28a3c" />
      <path d="M10 58 C24 56 41 62 50 73 C59 62 76 56 90 58 C87 76 65 93 50 93 C35 93 13 76 10 58 Z" fill="#ffffff" />
      <g fill="#22304d">{EYES[mood]}</g>
      <ellipse cx="50" cy="73" rx="7" ry="5.4" fill="#22304d" />
      <path d={mood === 'happy' ? 'M41 81q9 11 18 0z' : 'M43 83q7 5 14 0'} fill={mood === 'happy' ? '#d63f74' : 'none'} stroke="#22304d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="25" cy="68" r="5" fill="#ffc2ad" /><circle cx="75" cy="68" r="5" fill="#ffc2ad" />
    </svg>
  );
}
