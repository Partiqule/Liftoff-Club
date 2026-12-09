import { WordmarkArt } from '@/components/wordmark-art'

/**
 * Cut paper day and night, drawn to match the club posters.
 * Shapes meet shapes. No outlines and no glow.
 */
export function CutPaperHero({ night }: { night: boolean }) {
  const sky = night ? '#1a2d4e' : '#1f6f78'
  const cloudA = night ? '#4a4568' : '#f0b09a'
  const cloudB = night ? '#3a4a62' : '#f6efe2'
  const cloudC = night ? '#2c3c58' : '#e7a48e'
  const hillA = night ? '#2f4638' : '#7d8b4a'
  const hillB = night ? '#243e3a' : '#5e7340'
  const hillC = night ? '#1c4a48' : '#3e8f86'
  const hillD = night ? '#163832' : '#2f6d66'
  const ground = '#f3e9d2'
  const sun = '#e8b23a'

  return (
    <div className={night ? 'cut-hero-frame is-night' : 'cut-hero-frame'}>
      <div className="cut-hero-mark">
        <WordmarkArt />
      </div>
      <svg className="cut-hero" viewBox="0 0 390 520" role="img" aria-label={night ? 'Night paper scene' : 'Day paper scene'}>
        <defs>
          <filter id="paper-grain" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="3" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.28  0 0 0 0.22 0" result="speck" />
            <feComposite in="speck" in2="SourceAlpha" operator="in" result="grain" />
            <feBlend in="SourceGraphic" in2="grain" mode="multiply" />
          </filter>
          <filter id="torn" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="8" result="rip" />
            <feDisplacementMap in="SourceGraphic" in2="rip" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
        <g filter="url(#paper-grain)">
          <rect width="390" height="520" fill={sky} />
          {night ? null : <circle cx="214" cy="268" r="86" fill={sun} />}
          <g filter="url(#torn)">
            <Cloud cx={78} cy={188} fill={cloudA} scale={1.05} />
            <Cloud cx={300} cy={210} fill={cloudB} scale={1.15} />
            <Cloud cx={150} cy={236} fill={cloudC} scale={0.72} />
            {night ? <Cloud cx={230} cy={150} fill={cloudA} scale={0.85} /> : null}
            <ellipse cx="70" cy="360" rx="150" ry="78" fill={hillA} />
            <ellipse cx="250" cy="378" rx="180" ry="86" fill={hillB} />
            <ellipse cx="120" cy="410" rx="170" ry="70" fill={hillC} />
            <ellipse cx="300" cy="424" rx="160" ry="64" fill={hillD} />
          </g>
          <path d="M0 456c40-28 90-18 140-28 54-10 80 16 140 6 48-8 70 10 110 2v84H0z" fill={ground} />
          {night ? <NightSky /> : <DayRocket />}
          <Family night={night} />
        </g>
      </svg>
    </div>
  )
}

function Cloud({ cx, cy, fill, scale }: { cx: number; cy: number; fill: string; scale: number }) {
  const bumps = [
    [0, 0, 34],
    [-28, 8, 26],
    [30, 6, 28],
    [-8, -16, 22],
    [14, 16, 20],
    [-40, -2, 16],
    [46, 2, 16],
  ]
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {bumps.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={fill} />
      ))}
    </g>
  )
}

function DayRocket() {
  return (
    <g>
      <g transform="translate(214 168)">
        <Cloud cx={18} cy={36} fill="#e8b23a" scale={0.72} />
        <Cloud cx={34} cy={58} fill="#f0b09a" scale={0.55} />
        <Cloud cx={8} cy={62} fill="#f6efe2" scale={0.42} />
      </g>
      <g transform="translate(248 86) rotate(-28)">
        <path d="M-16 48l-10 16h10z" fill="#f7f3ea" />
        <path d="M16 48l10 16h-10z" fill="#f7f3ea" />
        <rect x="-9" y="8" width="18" height="62" rx="2" fill="#f7f3ea" />
        <path d="M-9 10c0-16 6-28 9-34 3 6 9 18 9 34z" fill="#f7f3ea" />
        <rect x="-9" y="28" width="18" height="5" fill="#173f4f" />
        <rect x="-9" y="42" width="18" height="5" fill="#173f4f" />
        <rect x="-9" y="56" width="18" height="4" fill="#173f4f" />
      </g>
      <Star x={48} y={78} />
      <Star x={150} y={64} />
      <circle cx="118" cy="108" r="2.2" fill="#f3e9d2" />
    </g>
  )
}

function NightSky() {
  return (
    <g>
      <circle cx="268" cy="92" r="8" fill="#f7f1e2" />
      {[
        [46, 70, 1.1],
        [90, 48, 0.8],
        [130, 86, 1],
        [176, 58, 0.7],
        [210, 40, 0.9],
        [320, 64, 0.8],
        [340, 110, 0.7],
      ].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#d9d3c4" opacity="0.55" />
      ))}
    </g>
  )
}

function arm(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const reach = 34
  const tipx = x1 + (dx / len) * reach
  const tipy = y1 + (dy / len) * reach
  const nx = (-dy / len) * 4.2
  const ny = (dx / len) * 4.2
  return `M${x1 + nx} ${y1 + ny} L${tipx + nx * 0.45} ${tipy + ny * 0.45} L${tipx - nx * 0.45} ${tipy - ny * 0.45} L${x1 - nx} ${y1 - ny} Z`
}

function Star({ x, y }: { x: number; y: number }) {
  return <path d={`M${x} ${y - 8}l1.6 6.2h6.4l-5.2 3.8 2 6.2-4.8-3.6-4.8 3.6 2-6.2-5.2-3.8h6.4z`} fill="#f3e9d2" />
}

function Family({ night }: { night: boolean }) {
  const ink = night ? '#3a2418' : '#5c3a28'
  const aim = night ? { x: 268, y: 92 } : { x: 250, y: 70 }
  return (
    <g fill={ink}>
      <circle cx="92" cy="418" r="16" />
      <path d="M70 436c4-8 10-12 22-12s18 4 22 12c6 16 8 36 6 52h-56c-2-16 0-36 6-52z" />
      <circle cx="132" cy="430" r="12" />
      <path d="M146 426c8-2 14 2 12 8-6 2-12 0-14-4 4 6 2 10-2 12-2-6-4-10-8-12 4-2 8-4 12-4z" />
      <path d="M118 444c3-6 8-8 14-8 8 0 14 4 16 12 4 8 2 20-2 32h-26c0-12 2-24-2-36z" />
      <path d={arm(138, 446, aim.x, aim.y)} />
    </g>
  )
}
