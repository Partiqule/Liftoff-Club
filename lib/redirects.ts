/** Old public paths that should land on the page that replaced them. */
export const LEGACY_REDIRECTS = [
  { source: '/tonight', destination: '/', permanent: true },
  { source: '/parents', destination: '/settings', permanent: true },
  { source: '/for-parents', destination: '/settings', permanent: true },
  { source: '/calendar', destination: '/launches', permanent: true },
  { source: '/brief', destination: '/', permanent: true },
  { source: '/companies', destination: '/launches', permanent: true },
  { source: '/companies/:slug', destination: '/launches', permanent: true },
  { source: '/constellations', destination: '/sky', permanent: true },
  { source: '/events', destination: '/launches', permanent: true },
  { source: '/about/build', destination: '/', permanent: true },
  { source: '/rockets/:slug', destination: '/launches', permanent: true },
  { source: '/launches/:id/day', destination: '/launches/:id', permanent: true },
] as const
