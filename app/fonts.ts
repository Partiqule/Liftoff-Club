import localFont from 'next/font/local'

/**
 * One geometric sans for titles, reading, and labels.
 * Jost, by Owen Earl. Copyright 2020 The Jost Project Authors.
 * SIL Open Font License 1.1. Latin files from @fontsource/jost.
 */
export const jost = localFont({
  src: [
    {
      path: '../node_modules/@fontsource/jost/files/jost-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../node_modules/@fontsource/jost/files/jost-latin-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
  ],
  display: 'swap',
  variable: '--font-jost',
  adjustFontFallback: 'Arial',
  preload: true,
  fallback: ['Futura', 'Trebuchet MS', 'sans-serif'],
})
