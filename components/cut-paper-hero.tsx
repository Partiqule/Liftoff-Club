/** Original cut paper day and night. Shapes meet shapes. No outlines and no glow. */
export function CutPaperHero({ night }: { night: boolean }) {
  return (
    <svg className="cut-hero" viewBox="0 0 390 280" role="img" aria-label={night ? 'Night paper scene' : 'Day paper scene'}>
      <rect width="390" height="280" fill={night ? '#173f4f' : '#1f6f78'} />
      {night ? null : <circle cx="300" cy="78" r="54" fill="#e8b23a" />}
      <path d="M20 70c28-18 40-8 62 2 18 8 30-6 52-2 16 4 22 16 40 10 20-6 34 8 58 4 18-4 30 10 48 6 22-6 40 4 70 0v40H20z" fill={night ? '#2a3048' : '#f3e9d2'} />
      <path d="M40 96c22-10 36 4 54 0 16-4 28 8 48 4 22-6 30 6 52 2 18-4 36 8 60 2 20-4 34 6 56 0v36H40z" fill={night ? '#3a2a3c' : '#f0b7a2'} />
      <path d="M0 168c40-28 70-10 110-24 36-12 60 8 100-6 34-12 70 6 110-8 30-10 50 4 70-6v70H0z" fill={night ? '#243628' : '#6b7c3a'} />
      <path d="M0 196c50-20 80 6 130-8 40-12 70 10 120-4 36-10 60 8 140-6v70H0z" fill={night ? '#1d4a52' : '#3e8f86'} />
      <path d="M0 230c60-16 100 8 160-6 40-10 70 12 150-4 20-4 50 6 80-2v56H0z" fill={night ? '#142832' : '#f3e9d2'} />
      {night ? (
        <circle cx="250" cy="64" r="3.2" fill="#f3e9d2" />
      ) : (
        <g>
          <rect x="214" y="28" width="10" height="36" rx="2" fill="#f7f3ea" />
          <rect x="212" y="40" width="14" height="4" fill="#173f4f" />
          <rect x="212" y="52" width="14" height="4" fill="#173f4f" />
          <path d="M206 64h26l-6 16h-14z" fill="#e8b23a" />
          <path d="M210 78h18l-4 12h-10z" fill="#f0b7a2" />
          <path d="M214 88h10l-2 8h-6z" fill="#f3e9d2" />
        </g>
      )}
      <path d="M118 214c6-16 14-16 20 0l8 16h-36z" fill="#6a442c" />
      <circle cx="128" cy="196" r="8" fill="#6a442c" />
      <path d="M156 218c4-12 10-12 14 0l6 12h-26z" fill="#7a5236" />
      <circle cx="163" cy="204" r="6" fill="#7a5236" />
      <path d="M166 206l16-22 4 3-14 20z" fill="#7a5236" />
      {night
        ? [
            [40, 36],
            [90, 58],
            [150, 28],
            [200, 48],
            [330, 40],
          ].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="#f3e9d2" opacity="0.7" />)
        : [
            [46, 40],
            [120, 28],
            [180, 52],
          ].map(([x, y]) => (
            <path key={`${x}-${y}`} d={`M${x} ${y - 6}l1.4 4.6h4.8l-3.8 2.8 1.4 4.6-3.8-2.8-3.8 2.8 1.4-4.6-3.8-2.8h4.8z`} fill="#f3e9d2" />
          ))}
    </svg>
  )
}
