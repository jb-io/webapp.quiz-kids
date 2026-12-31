/** The treasure chest: goal of the way and reward of a round. */
export default function Chest({ open = false }: { open?: boolean }) {
  return (
    <svg className={`chest ${open ? 'open' : ''}`} viewBox="0 0 200 180" aria-hidden focusable={false}>
      <path d="M28 88h144v72q0 10-10 10H38q-10 0-10-10z" fill="#a8601f" />
      <path d="M28 88h144v22H28z" fill={open ? '#5c3310' : '#8a4c15'} />
      {open && <path d="M34 96q18-22 36-8 14-20 32-4 18-16 32 2 20-8 32 12v12H34z" fill="#ffc933" stroke="#dd9b00" strokeWidth="4" strokeLinejoin="round" />}
      <path d="M28 110h144M52 110v60M148 110v60" stroke="#ffc933" strokeWidth="9" fill="none" />
      <g className="chest-lid">
        <path d="M24 88V66q0-40 40-40h72q40 0 40 40v22z" fill="#c4752b" />
        <path d="M24 84h152M52 30v52M148 30v52" stroke="#ffc933" strokeWidth="9" fill="none" />
      </g>
      {!open && <><rect x="82" y="72" width="36" height="42" rx="9" fill="#ffc933" stroke="#dd9b00" strokeWidth="4" /><circle cx="100" cy="89" r="6" fill="#22304d" /><path d="M100 90v13" stroke="#22304d" strokeWidth="6" strokeLinecap="round" /></>}
    </svg>
  );
}
