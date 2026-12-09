/**
 * Hand drawn cut paper capitals. Cream, chunky, gently tilted.
 * The I in LIFTOFF is a plain bar.
 */
export function WordmarkArt({ className = 'wordmark-art', tone = 'cream' }: { className?: string; tone?: 'cream' | 'navy' }) {
  const fill = tone === 'navy' ? '#173f4f' : '#f3e9d2'
  const filterId = 'wordmark-paper'
  return (
    <svg className={className} viewBox="0 0 760 78" role="img" aria-label="Liftoff Club">
      <defs>
        <filter id={filterId} x="-2%" y="-10%" width="104%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="noise" />
          <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.75  0 0 0 0 0.7  0 0 0 0 0.6  0 0 0 0.55 0" result="speck" />
          <feComposite in="speck" in2="SourceAlpha" operator="in" result="grain" />
          <feBlend in="SourceGraphic" in2="grain" mode="multiply" />
        </filter>
      </defs>
      <g fill={fill} filter={`url(#${filterId})`}>
        <path transform="rotate(-5 24 40)" d="M6 8h18v40h32v16H6z" />
        <path transform="translate(58 4) rotate(4 10 34)" d="M4 4h16v60H4z" />
        <path transform="translate(88 6) rotate(-3 26 32)" d="M4 4h48v15H22v12h24v14H22v21H4z" />
        <path transform="translate(156 4) rotate(3 30 36)" d="M2 6h56v15H38v45H22V21H2z" />
        <path transform="translate(226 6) rotate(-4 28 32)" fillRule="evenodd" d="M28 2a26 26 0 1 1 0 52 26 26 0 1 1 0-52zM28 16a12 12 0 1 0 0 24 12 12 0 1 0 0-24z" />
        <path transform="translate(300 6) rotate(3 26 32)" d="M4 4h48v15H22v12h24v14H22v21H4z" />
        <path transform="translate(366 8) rotate(-2 26 30)" d="M4 2h46v15H22v12h22v14H22v19H4z" />
        <path transform="translate(448 10) rotate(3 22 28)" d="M44 10C28 2 8 8 4 26c-4 16 4 30 20 34 8 2 16 0 22-6l-10-10c-3 3-6 4-10 3-8-2-12-10-9-18 3-8 12-12 20-8z" />
        <path transform="translate(520 8) rotate(-4 16 32)" d="M6 8h18v40h28v16H6z" />
        <path transform="translate(572 12) rotate(3 22 28)" d="M8 8h16v28c0 8 4 12 12 12s12-4 12-12V8h16v32c0 16-10 26-28 26S8 56 8 40z" />
        <path transform="translate(640 8) rotate(-3 22 32)" fillRule="evenodd" d="M6 8h26c12 0 18 6 18 14 0 6-4 11-12 13 8 2 12 7 12 14 0 10-8 16-20 16H6zm14 12v12h8c4 0 6-2 6-6s-2-6-6-6zm0 18v14h10c4 0 6-2 6-7s-2-7-6-7z" />
      </g>
    </svg>
  )
}
